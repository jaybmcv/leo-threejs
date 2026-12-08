"""Build the desktop Mars maps from a USGS Viking JPEG and PDS MEGDR IMG.
Usage: python prepare-mars.py viking-source.jpg mola.img output_directory
Requires Pillow and NumPy. Input links and pixel conventions are in the asset notes.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

def main(viking, mola, output):
    dest = Path(output)
    dest.mkdir(exist_ok=True, parents=True)
    Image.MAX_IMAGE_PIXELS = 260_000_000
    with Image.open(viking) as src:
        if src.size != (21339, 10670):
            raise ValueError(f"Unexpected Viking map size {src.size}")
        src.draft('RGB', (4400, 2200))
        src.convert('RGB').resize((4096, 2048), Image.Resampling.LANCZOS).save(
            dest/'mars-viking-4k.webp', quality=90, method=6)
    # MEGDR starts at 0 E. The Viking JPEG starts at 180 W; both run north to south.
    height = np.fromfile(mola, dtype='>i2').reshape(2880,5760)
    metres = np.roll(height, 2880, axis=1).astype('float32')
    grid = np.asarray(Image.fromarray(metres).resize((2048,1024), Image.Resampling.LANCZOS))
    dy = np.pi*3396190/1024
    latitude = np.pi*(.5-(np.arange(1024)+.5)/1024)
    dx = dy*np.maximum(.035,np.cos(latitude))[:,None]
    east_slope = (np.roll(grid,-1,axis=1)-np.roll(grid,1,axis=1))/(2*dx)
    north_slope = -np.gradient(grid,axis=0)/dy
    # Modest vertical exaggeration keeps relief legible through the ship's windows.
    x, y = -4*east_slope, -4*north_slope
    norm = np.sqrt(1+x*x+y*y)
    rgb = np.uint8(np.clip(np.stack((x/norm,y/norm,1/norm),axis=2)*127.5+127.5,0,255).round())
    Image.fromarray(rgb).save(dest/'mars-mola-normal-2k.webp', quality=95, method=6)
if __name__ == '__main__':
    main(*sys.argv[1:])
