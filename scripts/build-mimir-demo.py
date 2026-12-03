"""Assemble the three MIMIR HTML exports into one self-contained player."""

import argparse
from collections import Counter
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
SOURCES = {
    "overview": "MIMIR-概述.html",
    "core": "MIMIR-核心场景演示.html",
    "summary": "MIMIR-项目总结.html",
}

STAGE_CSS = {
    "overview": """
        .shell {max-width:none; margin:0; padding:0}
        .shell>header,.shell>footer,#film>.intro,#film>.chapters,#film>.options,.cinema>.transport {display:none}
        #film>.cinema {border:0; box-shadow:none}
        .cinema>.stage {width:100%; margin:0}
    """,
    "core": """
        .demo-shell {max-width:none; margin:0; padding:0}
        .demo-shell>header,.demo-intro,.demo-controls,.demo-shell nav,.demo-footnote {display:none}
        .demo-cinema {margin:0; border:0; border-radius:0; box-shadow:none}
        #boot {display:none}
    """,
    "summary": """
        body>main {max-width:none; margin:0; padding:0}
        main>header,main>footer,.cover,.under,#chapters {display:none}
        .cinema {margin:0; border:0; border-radius:0; box-shadow:none}
        #film {height:100vh; object-fit:contain}
    """,
}

# Drive each Remotion composition from the original music clock. The page
# owns audio playback so cuts between documents inherit the play gesture.
REMOTION_BRIDGE = """
  {
    let tracks = [t.current, n.current].filter(Boolean);
    let lastFrame = -1;
    const frameAt = seconds => Math.min(FPS * LENGTH - 1, Math.floor(seconds * FPS));
    window.mimirPart = {
      media: () => tracks,
      attach(next) {
        for (const track of tracks) {
          track.removeAttribute('src');
          track.load();
        }
        tracks = next;
      },
      time() {
        const seconds = tracks[0].currentTime;
        const frame = frameAt(seconds);
        if (frame !== lastFrame) {
          r.seekTo(frame);
          lastFrame = frame;
        }
        for (const track of tracks.slice(1)) {
          if (!track.paused && Math.abs(track.currentTime - seconds) > .35) {
            track.currentTime = seconds;
          }
        }
        return seconds;
      },
      ended: () => tracks[0].ended || tracks[0].currentTime >= LENGTH,
      seek(seconds) {
        lastFrame = frameAt(seconds);
        r.seekTo(lastFrame);
        for (const track of tracks) track.currentTime = seconds;
      },
      play(muted) {
        for (const track of tracks) track.muted = muted;
        return Promise.all(tracks.map(track => track.play()));
      },
      pause() {
        for (const track of tracks) track.pause();
      },
      mute(muted) {
        for (const track of tracks) track.muted = muted;
      },
    };
  }
"""

VIDEO_BRIDGE = """
<script>
  let feature = document.getElementById('film');
  window.mimirPart = {
      media: () => [feature],
      attach([video]) {
        feature.removeAttribute('src');
        feature.load();
        feature = video;
      },
      time: () => feature.currentTime,
      ended: () => feature.ended,
      seek: time => { feature.currentTime = time; },
      play: muted => { feature.muted = muted; return feature.play(); },
      pause: () => feature.pause(),
      mute: muted => { feature.muted = muted; },
  };
</script>
"""


def replace_once(document, marker, replacement):
    if document.count(marker) != 1:
        raise ValueError(f"Unexpected source layout near {marker!r}")
    return document.replace(marker, replacement, 1)


def for_screen(name, document):
    css = "html,body{margin:0!important;overflow:hidden}" + STAGE_CSS[name]
    head, end, body = document.rpartition("</head>")
    if not end:
        raise ValueError(f"Missing head in {name}")
    document = head + f"<style>{css}</style>" + end + body

    if name == "summary":
        return replace_once(document, "</body>", VIDEO_BRIDGE + "</body>")

    if name == "overview":
        marker = "window.__mimirPlayer=r;"
        fps, length = 60, 120
    else:
        marker = 'let a=({detail:e})=>{zv(),i(e.frame)}'
        fps, length = 30, 360
        document = replace_once(
            document, "durationInFrames:10800,fps:30,initialFrame:45",
            "durationInFrames:10800,fps:30,initialFrame:45,moveToBeginningWhenEnded:!1,muted:!0,numberOfSharedAudioTags:0",
        )
    bridge = REMOTION_BRIDGE.replace("FPS", str(fps)).replace("LENGTH", str(length))
    return replace_once(document, marker, bridge + marker)


def pack_page(page):
    # The original export repeats some complete images in separate UI states.
    # Store those byte-for-byte assets once, keeping the three films lossless.
    pattern = re.compile(r"data:[\w.+/-]+;base64,[A-Za-z0-9+/=]{512,}")
    counts = Counter(match[0] for match in pattern.finditer(page))
    assets = [uri for uri, count in counts.items() if count > 1]
    if not assets:
        return page
    if "__MIMIR_SHARED_ASSET_" in page:
        raise ValueError("Asset marker already present in source")
    for index, uri in enumerate(assets):
        page = page.replace(uri, f"__MIMIR_SHARED_ASSET_{index}__")
    return {"html": page, "assets": assets}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exports", type=Path, help="Folder containing the original MIMIR HTML exports")
    parser.add_argument("--output", type=Path, default=ROOT / "static/demos/mimir.html")
    args = parser.parse_args()
    template = (ROOT / "scripts/mimir-player.html").read_text(encoding="utf-8")
    chapters = []
    for name, filename in SOURCES.items():
        path = args.exports / filename
        if not path.is_file():
            path = args.exports / f"{name}.html"
        page = for_screen(name, path.read_text(encoding="utf-8-sig"))
        data = json.dumps(pack_page(page), ensure_ascii=False)
        data = re.sub(r"<(?=[/!]script|!--)", lambda _: r"\u003c", data, flags=re.IGNORECASE)
        chapters.append(f'<script type="application/json" id="{name}-source">{data}</script>')
    result = replace_once(template, "<!-- MIMIR SOURCES -->", "\n".join(chapters))
    args.output.write_text(result, encoding="utf-8", newline="\n")
    print(f"{args.output} ({args.output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
