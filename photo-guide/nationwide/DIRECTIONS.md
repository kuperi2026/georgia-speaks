# რეგიონი → მიმართულება → მარშრუტები და ბარათები

მაგალითი: „აღმოაჩინე საქართველო“ → „კახეთი“ → „ლაგოდეხის ბუნება“. მიმართულებაში ზედა ნაწილში წასაკითხი მარშრუტია, ქვემოთ კი ადგილის ფოტოამბავი და რუკის ბმული. კახეთის სხვა მიმართულებებია თელავი–ალავერდი და სიღნაღი–ალაზნის ხედები. GPS დაუდასტურებელ გეგმებთან არ ჩანს.

## თბილისი → მცხეთა

„თბილისი“ → „თბილისიდან მცხეთისკენ“ → „მარშრუტის გახსნა“. იგივე მარშრუტია მცხეთა-მთიანეთის „მცხეთა და ჯვარი“ მიმართულებაშიც. GPS მხოლოდ მომხმარებლის ჩართვის შემდეგ მუშაობს. მოკლე ვარიანტი იყენებს უკვე გამოთვლილი თბილისი–ყაზბეგის გზის პირველ მონაკვეთს; მარშრუტის დასასრულს აღარ ითვლის დროს გერგეტამდე. პროგრესის მანძილი ითვლება მარშრუტის საწყისი ნიშნულიდან, არა გავლილი ოდომეტრით. დრო საორიენტაციოა.

გზად პირობითად ჩანს ფოტოამბის ბარათი. გვერდითაა თბილისის, ისტორიული მცხეთისა და ცალკე გადასახვევების ბარათები. ჯვრის მონასტერი ცალკე გადასახვევია; რუკაზე ნაჩვენები მცხეთის ნიშნული ჯვართან მისვლას არ ნიშნავს. ჯერ არც მოკლე და არც სრული ვარიანტი არაა გამოცდილი რეალურ გზაზე.

## Content updates without another APK

The direction-capable renderer accepts optional `directory` in the existing cumulative `guide.json` feed. It contains a map of known region IDs to full direction arrays for those regions. Each direction has:

- `id`: stable lowercase ID, unique within the region.
- `name`: all three current names, keyed `ka`, `en`, `ru`.
- `cards`: existing region-local place indices. A region override must group each existing place exactly once.
- `routes`: one or more objects, each with unique `id`, localized `name`, an optional `note` in `ka`, `en`, and `ru` (up to 800 characters each), and an ordered `stops` list of indices already in that direction's `cards`.

Example for Kakheti (real updates must include the other two directions as well):

```json
{"id":"telavi","name":{"ka":"თელავი და ალავერდი","en":"Telavi and Alaverdi","ru":"Телави и Алаверди"},"cards":[0,1],"routes":[{"id":"main","name":{"ka":"თელავი → ალავერდი","en":"Telavi → Alaverdi","ru":"Телави → Алаверди"},"stops":[0,1]}]}
```

Bump the feed revision for each change. Old APKs continue rendering the previous flat catalog and ignore `directory`. The new renderer falls back to bundled directions on invalid input. Current feed can regroup existing places and add read-only plans; it cannot publish new executable code, change map geometry, create a GPS route, or put travel instructions in a reference-only region. New offline map datasets and additional language UI are separate work.

For a whole-directory refresh, prepare a reviewed JSON mapping region IDs → direction IDs → `{ka,en,ru}` route notes, then run `node tools/build-direction-feed.cjs path-to-notes.json NEXT_REVISION` from `photo-guide`. The script validates coverage, preserves existing article text/photographs, and makes short KA/EN route notes visible inside current APKs that do not yet have the new hierarchy. New APKs show the three-language route note beside the itinerary, separate from the original article. Review the diff before publishing.
