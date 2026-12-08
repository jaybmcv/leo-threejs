# Exterior Mars

The desktop forward-window planet uses the [USGS Viking colourized global mosaic](https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m). NASA Ames registered Viking colour observations to USGS MDIM 2.1. The colour texture is a 4096 × 2048 reduction of the [1 km JPEG](https://astrogeology.usgs.gov/ckan/dataset/7131d503-cdc9-45a5-8f83-5126c0fd397e/resource/5ea881c6-01b3-41fa-a7af-42d2131b54f1/download/mars_viking_mdim21_clrmosaic_1km.jpg).

Terrain normals come from the [NASA Planetary Data System MGS MOLA 16 pixels/degree topography](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.lbl) and [associated binary grid](https://pds-geosciences.wustl.edu/mgs/mgs-m-mola-5-megdr-l3-v1/mgsl_300x/meg016/megt90n000eb.img). The normal map is 2048 × 1024. Run `python scripts/prepare-exterior-mars.py <viking.jpg> <megt90n000eb.img> src/brand` to reproduce both textures. Data credit goes to the Viking and Mars Global Surveyor MOLA instrument teams, NASA and USGS.

The source mosaic is colourized. Lighting, dust scattering, fourfold relief and a four-minute rotation are artistic choices for the view through the ship’s windows. Reduced-motion mode holds the planet still.
