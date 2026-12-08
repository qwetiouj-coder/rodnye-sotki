// Owner's exported layout (2026-12-08), coordinates unchanged.
export const SHOP_LAYOUT={
  "format": "rodnye-shop-interior-v1",
  "locationId": "shop_interior",
  "width": 12,
  "height": 6,
  "tileArtPx": 32,
  "worldTilePx": 64,
  "coordinateOrigin": "top-left, zero-based; wall y=-1",
  "entry": {
    "x": 5,
    "y": 5,
    "width": 2
  },
  "floor": "shop_gray_tile",
  "wall": "shop_beige_wall",
  "wallHeightArtPx": 64,
  "wallHeightWorldPx": 128,
  "wallHeightTiles": 2,
  "border": "shop_brown_trim",
  "objects": [
    {
      "id": "fridge_double",
      "x": 4,
      "y": 0,
      "w": 2,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 62,
        "height": 75,
        "anchorX": 31,
        "anchorY": 75
      }
    },
    {
      "id": "fridge_single",
      "x": 6,
      "y": 0,
      "w": 1,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 28,
        "height": 67,
        "anchorX": 14,
        "anchorY": 67
      }
    },
    {
      "id": "checkout",
      "x": 1,
      "y": 2,
      "w": 4,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 126,
        "height": 56,
        "anchorX": 63,
        "anchorY": 56
      }
    },
    {
      "id": "deli_dairy",
      "x": 5,
      "y": 2,
      "w": 3,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 94,
        "height": 58,
        "anchorX": 47,
        "anchorY": 58
      }
    },
    {
      "id": "shelf_end",
      "x": 2,
      "y": 0,
      "w": 2,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 62,
        "height": 68,
        "anchorX": 31,
        "anchorY": 68
      }
    },
    {
      "id": "snack_rack",
      "x": 1,
      "y": 0,
      "w": 1,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 28,
        "height": 58,
        "anchorX": 14,
        "anchorY": 58
      }
    },
    {
      "id": "deli_meat",
      "x": 8,
      "y": 2,
      "w": 3,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 94,
        "height": 55,
        "anchorX": 47,
        "anchorY": 55
      }
    },
    {
      "id": "fridge_triple",
      "x": 8,
      "y": 4,
      "w": 3,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 94,
        "height": 78,
        "anchorX": 47,
        "anchorY": 78
      }
    },
    {
      "id": "produce",
      "x": 1,
      "y": 4,
      "w": 3,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 94,
        "height": 42,
        "anchorX": 47,
        "anchorY": 42
      }
    },
    {
      "id": "shelf_small",
      "x": 0,
      "y": 0,
      "w": 1,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 28,
        "height": 44,
        "anchorX": 14,
        "anchorY": 44
      }
    },
    {
      "id": "shelf_grocery",
      "x": 7,
      "y": 0,
      "w": 3,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 94,
        "height": 79,
        "anchorX": 47,
        "anchorY": 79
      }
    },
    {
      "id": "stock_shelf",
      "x": 10,
      "y": 0,
      "w": 2,
      "h": 1,
      "flipX": false,
      "collision": true,
      "visual": {
        "width": 62,
        "height": 33,
        "anchorX": 31,
        "anchorY": 33
      }
    },
    {
      "id": "clock",
      "x": 10,
      "y": -1,
      "w": 1,
      "h": 0,
      "flipX": false,
      "collision": false,
      "visual": {
        "width": 28,
        "height": 28,
        "anchorX": 14,
        "anchorY": 28
      }
    }
  ]
};
export const SHOP_ROOM=Object.freeze({id:'shop_interior',name:'Магазин',w:12,h:6,minX:-.375,maxX:12.375,minY:-2,maxY:6.5});
export const SHOP_OUTSIDE=Object.freeze({x:16,y:14});
export const SHOP_INSIDE=Object.freeze({x:5,y:5});
export const SHOP_ZINA=Object.freeze({x:2,y:1,name:'Зина'});
export function shopTileAt(x,y){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=SHOP_ROOM.w||y>=SHOP_ROOM.h)return null;
 const o=SHOP_LAYOUT.objects.find(o=>o.collision&&x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h);
 return {x,y,location:'shop_interior',open:true,terrain:'shopFloor',soil:'none',watered:false,crop:null,object:o?{type:'shopFurniture',id:o.id}:x===SHOP_ZINA.x&&y===SHOP_ZINA.y?{type:'shopkeeper',id:'zina'}:null,landmark:null,pond:null};
}
