#!/usr/bin/env python3
"""Actualiza contadores de solicitudes de MP4 de GitHub Releases, sin usuarios ni cookies."""
import datetime as dt
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen

REPO = "pastranaalex-glitch/pastranaalex-glitch.github.io"
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "herramientas-teocraticas" / "videos-estadisticas.json"
TAGS = {
    "biblicos": "videos-biblicos-2026-12",
    "naturaleza": "videos-naturaleza-2026-12",
}
FILES = {
    "paraiso-salud-juventud-paz": ("biblicos", "Paraiso_Salud_Juventud_Animales_FINAL_16x9.mp4"),
    "promesas-biblicas": ("biblicos", "Promesas_Biblicas_FINAL_INVITACION_AVISO_IA.mp4"),
    "jesus-nacio-25-diciembre": ("biblicos", "Jesus_25_Diciembre_VERSION_EXPLICADA_16x9.mp4"),
    "el-sonido-que-falta": ("naturaleza", "1.20EL_SONIDO_QUE_FALTA_VERSION_FINAL_1080P.mp4"),
    "cuando-el-mar-responde": ("naturaleza", "CUANDO_EL_MAR_RESPONDE_1080P_OPTIMIZADO.mp4"),
}

def get_release(tag):
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "HT-ContadorVideos/1"}
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = "Bearer " + token
    url = f"https://api.github.com/repos/{REPO}/releases/tags/{tag}"
    with urlopen(Request(url, headers=headers), timeout=30) as response:
        obj = json.load(response)
    if not isinstance(obj, dict) or obj.get("tag_name") != tag or obj.get("draft"):
        raise ValueError(f"GitHub Release no válido: {tag}")
    return obj

def build(prev, releases):
    prev_videos = prev.get("videos", {}) if isinstance(prev.get("videos"), dict) else {}
    prev_assets = prev.get("activos", {}) if isinstance(prev.get("activos"), dict) else {}
    videos, activos = {}, {}
    for video_id, (group, filename) in FILES.items():
        release = releases[group]
        matching = [a for a in release.get("assets", [])
                    if isinstance(a, dict) and a.get("name") == filename
                    and a.get("state") == "uploaded"]
        if len(matching) != 1:
            raise ValueError(f"Archivo no encontrado o duplicado: {video_id}")
        asset = matching[0]
        if (type(asset.get("id")) is not int or type(asset.get("download_count")) is not int
            or asset["download_count"] < 0 or asset["id"] < 1):
            raise ValueError(f"Contador inválido: {video_id}")
        expected = f"https://github.com/{REPO}/releases/download/{TAGS[group]}/{filename}"
        if asset.get("browser_download_url") != expected:
            raise ValueError(f"URL inesperada: {video_id}")
        history = dict(prev_assets.get(video_id, {})) if isinstance(prev_assets.get(video_id), dict) else {}
        asset_id = str(asset["id"])
        history[asset_id] = max(int(history.get(asset_id, 0)), asset["download_count"])
        activos[video_id] = history
        previous = prev_videos.get(video_id, {})
        baseline = previous.get("descargas", 0) if isinstance(previous, dict) else 0
        if type(baseline) is not int or baseline < 0:
            baseline = 0
        videos[video_id] = {"descargas": max(baseline, sum(history.values())), "disponible": True}
    return {"version": 1,
            "actualizado": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
            "descripcion": "Solicitudes de MP4 registradas por GitHub Releases. Pueden incluir reproducciones en línea; no son descargas completas ni visitantes únicos.",
            "videos": videos, "activos": activos}

def main():
    old = json.loads(OUT.read_text("utf-8")) if OUT.exists() else {}
    releases = {group: get_release(tag) for group, tag in TAGS.items()}
    new = build(old, releases)
    if new["videos"] == old.get("videos") and new["activos"] == old.get("activos"):
        print("Sin cambios en los contadores de vídeos")
        return
    OUT.write_text(json.dumps(new, ensure_ascii=False, indent=2, sort_keys=True) + "\n", "utf-8")
    print("Cifras actualizadas:", {k: v["descargas"] for k, v in new["videos"].items()})

if __name__ == "__main__":
    main()
