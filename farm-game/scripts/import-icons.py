from pathlib import Path
from PIL import Image
import shutil, sys
root=Path(sys.argv[1]); dest=Path('public/assets/icons'); dest.mkdir(exist_ok=True,parents=True)
original=Path('art/source/UI-ICONS'); original.mkdir(exist_ok=True,parents=True)
# Preserve original approved v2 icons, add only three new crops/currency and seed pouch.
for p in (root/'rodnye_sotki_icons_v2/icons').glob('*.png'):
    shutil.copyfile(p,dest/('icon_'+p.stem+'.png'))
for src,name in [(root/'a_clean_pixel_art_icon_sheet_on_a_transparent_chec.png','v2-original.png'),(root/'пиксельные_иконки_фермерского_инвентаря.png','expanded-original.png'),(root/'мешочек_с_пшеничными_семенами.png','wheat-seed-original.png')]: shutil.copyfile(src,original/name)
def crop(im,box,name):
    im=im.crop(box); alpha=im.getchannel('A').point(lambda a:255 if a>=128 else 0); im.putalpha(alpha); im=im.crop(alpha.getbbox()); im.thumbnail((28,28),Image.Resampling.NEAREST); out=Image.new('RGBA',(32,32));out.paste(im,((32-im.width)//2,(32-im.height)//2));out.save(dest/('icon_'+name+'.png'))
im=Image.open(original/'expanded-original.png').convert('RGBA'); w,h=im.size
for row,name in enumerate(['coin','wheat','potato']): crop(im,(round(w*3/4),round(h*row/3),w,round(h*(row+1)/3)),name)
im=Image.open(original/'wheat-seed-original.png').convert('RGBA');crop(im,(0,0,*im.size),'wheat_seed')
assert len(list(dest.glob('*.png')))==13
