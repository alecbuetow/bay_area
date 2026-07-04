# Converting your TIGER/Line Places download

You downloaded something like `tl_2024_06_place.zip` (06 = California FIPS code).
It contains a `.shp` + `.dbf` + `.shx` + `.prj`. Convert it to GeoJSON and filter
it down to just Bay Area cities.

## 1. Install GDAL (gives you `ogr2ogr`)

- Mac: `brew install gdal`
- Ubuntu/Debian: `sudo apt install gdal-bin`

## 2. Unzip and convert to GeoJSON

```bash
unzip tl_2024_06_place.zip -d tl_2024_06_place
ogr2ogr -f GeoJSON -t_srs EPSG:4326 ca_places.geojson tl_2024_06_place/tl_2024_06_place.shp
```

`-t_srs EPSG:4326` reprojects to plain lat/lon, which is what Leaflet expects.

## 4. Drop it into the app

```bash
cp bay-area-places.geojson bay-area-poll/public/geo/
```

The frontend fetches it from `/geo/bay-area-places.geojson` at runtime.

## Notes

- Each feature's `properties.GEOID` is a stable Census identifier — that's what
  gets used as `region_id` in the database, not the name (names can collide
  across states/counties; GEOIDs don't).
- If a city polygon looks oddly detailed/slow to render, you can simplify it:
  `ogr2ogr -simplify 0.0005 ...` trims vertex count without visibly changing
  the shape at city zoom levels.
