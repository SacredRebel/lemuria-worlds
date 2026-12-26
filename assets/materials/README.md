# Surfaces drawn with Material Maker

`village-paving.ptex` opens in Material Maker 1.8 (MIT). It starts from the program's own `mandala` example, in the colours of the game.

1. `material_maker --export-material --target "Godot/Godot 4 ORM" -o <folder> village-paving.ptex` writes the pictures at 2048.
2. One repeat of the pattern is 614 pixels: cut the square 300..914 from `_albedo` and `_normal`, scale it to 512, save as WebP.
3. They are kept in the map's public repository (`twin/data/paving`), fetched by hash (`app/scripts/assets/paving.json`) and used by `Paving.tsx`.
