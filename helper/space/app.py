"""Carries files for the My workplace page, which cannot reach other websites.

Two tools: get_file_part reads a piece of a generated file, put_tripo_image puts a chosen
picture into a Tripo upload slot. It keeps nothing and holds no passwords or keys.
"""
import base64
import json
import re
from urllib.parse import urljoin, urlsplit

import gradio as gr
import requests

PART, MAX = 2 * 1024 * 1024, 100 * 1024 * 1024
HOSTS = ("tripo3d.ai", "tripo3d.com", "elevenlabsusercontent.com", "hf.space")
STORE = "tripo-data.s3.us-west-2.amazonaws.com"


def allowed(url):
    u = urlsplit(str(url))
    host = (u.hostname or "").lower()
    if u.scheme != "https" or u.port or u.username or u.password or not (host == STORE or any(host == h or host.endswith("." + h) for h in HOSTS)):
        raise ValueError("Only https addresses on Tripo, ElevenLabs or Hugging Face Spaces are allowed.")
    return url


def get_file_part(url: str, offset: float = 0, length: float = 1048576) -> str:
    """Returns up to 2 MB of a generated file as base64, starting at offset.

    Args:
        url: A download link from Tripo, ElevenLabs or a Hugging Face Space.
        offset: The first byte to return.
        length: How many bytes to return, at most 2097152.
    """
    try:
        offset, length = int(offset), min(int(length), PART)
        if not 0 <= offset < MAX or length < 1:
            raise ValueError("offset or length is out of range.")
        allowed(url)
        for _ in range(4):  # every redirect is checked too
            r = requests.get(url, headers={"Range": f"bytes={offset}-{offset + length - 1}"}, stream=True, timeout=25, allow_redirects=False)
            if r.status_code not in (301, 302, 303, 307, 308):
                break
            url = allowed(urljoin(url, r.headers.get("location", "")))
            r.close()
        else:
            raise ValueError("Too many redirects.")
        total = re.search(r"/(\d+)$", r.headers.get("content-range", ""))
        if r.status_code == 416:
            return json.dumps({"size": int(total[1]) if total else offset, "offset": offset, "data": ""})
        if r.status_code in (401, 403, 404):
            raise ValueError("This link has expired or does not exist. Ask for a new one.")
        if not r.ok:
            raise ValueError(f"The other service answered with error {r.status_code}.")
        size = int(total[1]) if total else int(r.headers.get("content-length") or 0)
        if size > MAX:
            raise ValueError("This file is over 100 MB.")
        skip, out = (0 if r.status_code == 206 else offset), bytearray()
        for chunk in r.iter_content(65536):
            if skip:
                cut = min(skip, len(chunk))
                skip, chunk = skip - cut, chunk[cut:]
            out += chunk[: length - len(out)]
            if len(out) >= length:
                break
        r.close()
        return json.dumps({"size": size or None, "offset": offset, "type": r.headers.get("content-type", ""), "data": base64.b64encode(bytes(out)).decode()})
    except ValueError as e:
        return json.dumps({"error": str(e)})
    except requests.RequestException:
        return json.dumps({"error": "The other service could not be reached."})


def put_tripo_image(upload_url: str, headers: str, data: str) -> str:
    """Puts one JPEG or PNG into an upload slot from tripo_create_image_upload_grant. Uses no Tripo credits.

    Args:
        upload_url: The slot's upload_url.
        headers: The slot's required_headers, as JSON text.
        data: The picture as base64, at most 2 MB.
    """
    try:
        u = urlsplit(str(upload_url))
        if u.scheme != "https" or u.port or u.username or u.hostname != STORE or not u.path.startswith("/creation/up/img/"):
            raise ValueError("Only a Tripo picture upload link is allowed.")
        body = base64.b64decode(data, validate=True)
        if not (body[:2] == b"\xff\xd8" or body[:4] == b"\x89PNG") or len(body) > PART:
            raise ValueError("Only a JPEG or PNG picture up to 2 MB can be sent.")
        keep = {k: str(v) for k, v in json.loads(headers or "{}").items() if k.lower() in ("content-type", "if-none-match", "x-amz-meta-owner-user-id")}
        r = requests.put(upload_url, data=body, headers=keep, timeout=25, allow_redirects=False)
        if r.status_code not in (200, 201, 204):
            raise ValueError(f"Tripo did not accept the picture (error {r.status_code}).")
        return json.dumps({"sent": True, "size": len(body)})
    except ValueError as e:
        return json.dumps({"error": str(e)})
    except requests.RequestException:
        return json.dumps({"error": "Tripo could not be reached."})


with gr.Blocks(title="Workplace helper") as demo:
    gr.Markdown("Carries generated files into the My workplace app. There is nothing to use here.")
    gr.api(get_file_part, api_name="get_file_part")
    gr.api(put_tripo_image, api_name="put_tripo_image")

if __name__ == "__main__":
    demo.launch(mcp_server=True)
