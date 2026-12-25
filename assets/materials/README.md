# Surfaces drawn with Material Maker

`village-paving.ptex` opens in Material Maker 1.8 (MIT). It starts from the program's own `mandala` example, in the colours of the game.

1. `material_maker --export-material --target "Godot/Godot 4 ORM" -o <folder> village-paving.ptex` writes the pictures at 2048.
2. One repeat of the pattern is 614 pixels: cut the square 300..914 from `_albedo` and `_normal`, scale it to 512, save as WebP.
3. They are `assets/export/worlds/earth-kit/paving/stone.webp` and `relief.webp`, used by `Paving.tsx`.
