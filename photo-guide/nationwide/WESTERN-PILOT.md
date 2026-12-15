# ქუთაისი → მარტვილი · ხონისა და მათხოჯის გავლით

„აღმოაჩინე საქართველო“ → „იმერეთი“ → „ქუთაისიდან მარტვილისკენ“ → მარშრუტის გახსნა. GPS ნებაყოფლობითია. რუკა, მარტვილამდე დარჩენილი გზის მანძილი და ნიშნულის წასაკითხი ბარათი ერთად ჩანს, ხმოვანი დაკვრისა და ჩანართების გადართვის გარეშე. ბარათის ტექსტი ხელით იხსნება. ფოტოამბების ეკრანის ძველი ჩანართი რჩება ცალკე დასათვალიერებლად.

მათხოჯთან ჩანს **ოკაცესკენ გადასახვევი**. აპი ამ ადგილს არ უწოდებს კანიონთან მისვლას და ავტომატურად არ გადაამისამართებს გორდისკენ. ეს თბილისიდან ან სხვა გზიდან ოკაცესკენ ნავიგაცია არ არის. მარშრუტი მარტვილის ქალაქში მთავრდება, არა მარტვილის კანიონთან.

## Geometry and sources

- Selected, explicitly constrained corridor, not every route between the towns. OSM/FOSSGIS OSRM car route exported 2026-12-15 UTC with Kutaisi square, the shared Matkhoji junction, and Martvili town. The path traverses the Khoni corridor, using Sh53 at the junction. [Exact OSRM request](https://routing.openstreetmap.de/routed-car/route/v1/driving/42.7050,42.2712;42.4393724,42.3898867;42.3792,42.4158?overview=full&geometries=geojson&annotations=distance,duration&steps=true). The 720 coordinates are bundled in `preview/western-data.js` as latitude/longitude with cumulative planned seconds. No live routing request is made on the device and GPS coordinates are not sent.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived machine-readable route is provided in `preview/western-data.js` under ODbL. Include its immutable source URL in the next distributed release notes.
- [Matkhoji OSM node 471325398](https://www.openstreetmap.org/node/471325398) connects the Sh53 main-road ways and the Sh116 branch. [Official Sh116 listing](https://www.matsne.gov.ge/ka/document/view/6764568). The OSM [Gordi visitor centre](https://www.openstreetmap.org/node/3583287515) and [canyon](https://www.openstreetmap.org/node/3583287514) are distinct locations, both off this GPS corridor. No turn side, live access, road conditions, or parking is asserted.
- [Okatse Canyon trail (Agency of Protected Areas)](https://old.apa.gov.ge/en/eco-tourism/Trails/okaces-kanionis-turistuli-bilkebi/okaces-kanionis-biliki) documents the visitor centre, Dadiani Forest Park and the cliffside walkway. [Georgia Travel: Martvili Canyon](https://georgia.travel/martvili-canyon) is the source for the Abasha story.
- ETA uses routed reference times, not live traffic, closures or stops. App is a photo guide, not turn-by-turn navigation. Passengers can read on the move; drivers should only read when safely stopped.

## Repeatable pattern for other regions

A selectable corridor needs real road geometry, an explicitly located route start and finish, and separate checked anchor types for roadside landmarks, actual entrances, and detour junctions. Keep planned travel time apart from verified live traffic. Reuse `journey-progress.js` for projection and threshold logic; do not label editorial plans GPS-ready until those data and on-device checks exist. The 30 editorial directions do not by themselves provide nationwide GPS coverage.
