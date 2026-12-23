from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root / "public/wallpapers/terrain.svg").read_text(encoding="utf-8")
colors = {
    "#07111f": "#ffffff", "#14233e": "#f1f4f8", "#29264e": "#e7edf8",
    "#10172c": "#f5f7fb", "#7470d9": "#93b5ed", "#4f47a1": "#9db7e4",
    "#19213b": "#e8eef8", "#3278a7": "#5596c1", "#54a9cf": "#66a8d3",
    "#9583e9": "#8d87cf", "#6476c7": "#648ac7", "#8cd7ff": "#6ba9d8",
    "#8273d8": "#8791d0", "#0a1324": "#ffffff", "#080e1c": "#f2f5fa",
    "#d3e7ff": "#7495b9",
}
for before, after in colors.items():
    source = source.replace(before, after)
source = source.replace('stop-color="#93b5ed" stop-opacity=".42"', 'stop-color="#93b5ed" stop-opacity=".25"')
source = source.replace('stop-color="#f2f5fa" stop-opacity=".8"', 'stop-color="#f2f5fa" stop-opacity=".35"')
(root / "public/wallpapers/terrain-light.svg").write_text(source, encoding="utf-8")
