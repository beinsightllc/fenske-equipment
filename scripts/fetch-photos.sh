#!/usr/bin/env bash
set -euo pipefail
dir=public/machines
mkdir -p "$dir"
ua="FenskeEquipmentSite/1.0 (photo fetch for GitHub Pages)"
wiki() { curl -fsSL -A "$ua" -o "$dir/$1" "$2"; }
pex() { curl -fsSL -A "$ua" -o "$dir/$1" "https://images.pexels.com/photos/$2/pexels-photo-$2.jpeg?auto=compress&cs=tinysrgb&w=1600"; }
wiki svl75.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Kubota_SVL75-3_Sonoma_2026.jpg/1600px-Kubota_SVL75-3_Sonoma_2026.jpg"
wiki u35.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Kubota_U35-4_Sonoma_2026.jpg/1600px-Kubota_U35-4_Sonoma_2026.jpg"
wiki fox-dump.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Dump_Trailer_Dumping.jpg/1600px-Dump_Trailer_Dumping.jpg"
wiki bigtex.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6e/Dump_trailer_with_rock_cargo.jpg/1600px-Dump_trailer_with_rock_cargo.jpg"
wiki grapple.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e7/Skid_steer_grapple.jpg/1600px-Skid_steer_grapple.jpg"
wiki thumb.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Excavator_0026.jpg/1600px-Excavator_0026.jpg"
wiki bucket-tooth.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Excavator_bucket_%7E10082203.jpg/1600px-Excavator_bucket_%7E10082203.jpg"
wiki bucket-grade.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Benna_per_escavatore.jpg/1600px-Benna_per_escavatore.jpg"
wiki auger.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/2009-02-23_Skid_steer_with_extreme_duty_auger.jpg/1600px-2009-02-23_Skid_steer_with_extreme_duty_auger.jpg"
wiki forks.webp "https://upload.wikimedia.org/wikipedia/commons/a/a1/Skid-steer_attachments_05.webp"
pex hd-bucket.jpg 11973723
pex snowblower.jpg 31715048
pex cutter.jpg 8808933
pex grader.jpg 28753112
pex coupler.jpg 20609454
pex edge.jpg 11973723
echo "fetched $(find "$dir" -type f | wc -l) files"
