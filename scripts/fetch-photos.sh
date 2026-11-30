#!/usr/bin/env bash
set -euo pipefail
dir=public/machines
mkdir -p "$dir"
ua="FenskeEquipmentSite/1.0 (photo fetch for GitHub Pages)"
pexels() {
  curl -fsSL -A "$ua" -o "$dir/$1" "https://images.pexels.com/photos/$2/pexels-photo-$2.jpeg?auto=compress&cs=tinysrgb&w=1600"
}
wiki() {
  curl -fsSL -A "$ua" -o "$dir/$1" "$2"
}
pexels excavator-compact.jpg 20609454
pexels excavator-mini.jpg 40373056
pexels backhoe.jpg 34226756
pexels skid-steer.jpg 8808933
pexels telehandler.jpg 34132984
pexels roller.jpg 12230518
pexels wheel-loader.jpg 28753112
pexels track-loader.jpg 11973723
pexels scissor.jpg 15734987
pexels aerial.jpg 16105409
wiki excavator-jcb.jpg "https://upload.wikimedia.org/wikipedia/commons/a/ae/JCB_compact_excavator.JPG"
wiki telehandler-jcb.jpg "https://upload.wikimedia.org/wikipedia/commons/0/0b/JCB_telehandler_lifting_supplies.jpg"
wiki plate.jpg "https://upload.wikimedia.org/wikipedia/commons/0/00/Wacker_Neuson_DPU_6555_%2801%29.jpg"
wiki bucket.jpg "https://upload.wikimedia.org/wikipedia/commons/3/3e/Excavator_bucket_~10082203.jpg"
wiki bucket-2.jpg "https://upload.wikimedia.org/wikipedia/commons/9/97/Benna_per_escavatore.jpg"
wiki trailer-deck.jpg "https://upload.wikimedia.org/wikipedia/commons/5/5b/Open_tandem-axle_car_hauler_trailer_with_wood_deck%2C_Jonesboro%2C_Georgia.jpg"
echo "fetched $(find "$dir" -type f | wc -l) photos"
