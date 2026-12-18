Cow digestive system lab — GLB-aligned revision

This revision uses the uploaded cow_digestive_system_final.glb as the source of organ geometry.
The organ label anchors and food-route waypoints are calculated from the semantic GLB nodes and their transformed mesh bounds.
The slider now includes the rumination loop: first swallow -> rumen -> cud returns up the oesophagus -> re-chewing -> second swallow -> omasum -> abomasum -> intestines.

Run locally:
  python3 -m http.server 8000
Then open http://localhost:8000 in Chrome.

Note: the supplied GLB contains digestive organs only; it does not contain an external cow body mesh or a separate oesophagus/reticulum mesh. The oesophagus path and cud-return path are therefore drawn as an educational route connecting the actual supplied organ geometry. The stomach GLB node is a combined stomach-region mesh.
