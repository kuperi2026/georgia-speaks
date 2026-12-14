(() => {
'use strict';
const catalog = `
tbilisi|თბილისი|Tbilisi|Тбилиси|ძველი ქალაქი ფეხით: გოგირდის აბანოები, ციხე და ბაღი.|Walk the old town: sulfur baths, the fortress and the garden.|Прогулка по старому городу: серные бани, крепость и сад.|/cities-towns/tbilisi
აბანოთუბანი|Abanotubani|Абанотубани|Abanotubani, Tbilisi, Georgia|/abanotubani-in-tbilisi
ნარიყალა|Narikala Fortress|Крепость Нарикала|Narikala Fortress, Tbilisi, Georgia|/cities-towns/tbilisi
ბოტანიკური ბაღი|National Botanical Garden|Национальный ботанический сад|National Botanical Garden, Tbilisi, Georgia|/cities-towns/tbilisi
~
mtskheta-mtianeti|მცხეთა-მთიანეთი|Mtskheta–Mtianeti|Мцхета-Мтианети|მცხეთიდან ყაზბეგამდე: კულტურული გაჩერებები და კავკასიონის გზა. გამგზავრებამდე გადაამოწმე გზის შეზღუდვები.|From Mtskheta to Kazbegi: cultural stops and the Greater Caucasus highway. Check road restrictions before setting out.|От Мцхеты до Казбеги: исторические места и дорога через Большой Кавказ. Перед выездом проверьте ограничения.|/regions/mtskheta-mtianeti
სვეტიცხოველი|Svetitskhoveli Cathedral|Собор Светицховели|Svetitskhoveli Cathedral, Mtskheta, Georgia|https://whc.unesco.org/en/list/708
ჯვრის მონასტერი|Jvari Monastery|Монастырь Джвари|Jvari Monastery, Mtskheta, Georgia|https://whc.unesco.org/en/list/708
ანანურის ციხე|Ananuri Fortress|Крепость Ананури|Ananuri Fortress, Georgia|/ananuri-fortified-castle-ensemble
სტეფანწმინდა|Stepantsminda|Степанцминда|Stepantsminda, Georgia|/cities-towns/stepantsminda
გერგეტის სამება|Gergeti Trinity Church|Троицкая церковь в Гергети|Gergeti Trinity Church, Georgia|/gergeti-trinity-church
~
kakheti|კახეთი|Kakheti|Кахетия|ალაზნის ველი, ღვინის კულტურა და მონასტრები; ლაგოდეხისთვის ცალკე დღე გამოყავი.|Alazani Valley, wine culture and monasteries; set aside a separate day for Lagodekhi.|Алазанская долина, винная культура и монастыри. На Лагодехи выделите отдельный день.|/regions/kakheti
თელავი|Telavi|Телави|Telavi, Georgia|/cities-towns/telavi
ალავერდი|Alaverdi Cathedral|Собор Алаверди|Alaverdi Cathedral, Kakheti, Georgia|/alaverdi
სიღნაღი|Sighnaghi|Сигнахи|Sighnaghi old town, Georgia|/cities-towns/sighnaghi
ლაგოდეხის დაცული ტერიტორიები|Lagodekhi Protected Areas|Охраняемые территории Лагодехи|Lagodekhi Protected Areas Visitor Centre, Georgia|/lagodekhi-managed-reserve
~
shida-kartli|შიდა ქართლი|Shida Kartli|Шида-Картли|გორი, უფლისციხე და ატენის ხეობა. ეს კატალოგი ცხინვალის რეგიონში მარშრუტებს არ მოიცავს.|Gori, Uplistsikhe and the Ateni Valley. This catalog does not route into the Tskhinvali region/South Ossetia.|Гори, Уплисцихе и долина Атени. В каталоге нет маршрутов в Цхинвальский регион (Южную Осетию).|/regions/shida-kartli
გორი|Gori|Гори|Gori Fortress, Georgia|/regions/shida-kartli
უფლისციხე|Uplistsikhe Cave Town|Пещерный город Уплисцихе|Uplistsikhe Cave Town, Georgia|/uplistsikhe-cave-town
ატენის სიონი|Ateni Sioni Church|Атенский Сион|Ateni Sioni Church, Georgia|/ateni-sioni-church
~
kvemo-kartli|ქვემო ქართლი|Kvemo Kartli|Квемо-Картли|ბოლნისი და დმანისი ისტორიული გასვლაა; წალკის კანიონი ცალკე დაგეგმე.|Pair Bolnisi and Dmanisi for a heritage outing; plan Tsalka Canyon separately.|Болниси и Дманиси удобно объединить в историческую поездку, а каньон Цалки запланировать отдельно.|/regions/kvemo-kartli
ბოლნისის სიონი|Bolnisi Sioni Cathedral|Болнисский Сион|Bolnisi Sioni Cathedral, Georgia|/regions/kvemo-kartli
დმანისის მუზეუმ-ნაკრძალი|Dmanisi Museum-Reserve|Дманисский музей-заповедник|Dmanisi Museum Reserve, Georgia|/regions/kvemo-kartli
წალკის კანიონი|Tsalka Canyon|Цалкский каньон|Tsalka Canyon Dashbashi, Georgia|/tsalka-canyon
ალგეთის ეროვნული პარკი|Algeti National Park|Алгетский национальный парк|Algeti National Park Visitor Center, Manglisi, Georgia|/algeti-national-park
~
samtskhe-javakheti|სამცხე-ჯავახეთი|Samtskhe–Javakheti|Самцхе-Джавахети|ბორჯომის ხეობა, ახალციხე და ვარძია; ფარავანი მაღალმთიანი ცალკე გასვლაა.|The Borjomi Valley, Akhaltsikhe and Vardzia; Paravani is a separate highland outing.|Боржомское ущелье, Ахалцихе и Вардзия. Высокогорное озеро Паравани — отдельная поездка.|/regions/samtskhe-javakheti
ბორჯომი|Borjomi|Боржоми|Borjomi Central Park, Georgia|/regions/samtskhe-javakheti
ახალციხის ციხე (რაბათი)|Akhaltsikhe Castle (Rabati)|Крепость Рабат, Ахалцихе|Rabati Castle, Akhaltsikhe, Georgia|/regions/samtskhe-javakheti
ვარძია|Vardzia Cave Monastery|Пещерный монастырь Вардзия|Vardzia Cave Monastery, Georgia|/9-amazing-sights-in-samtskhe-javakheti
ფარავნის ტბა|Lake Paravani|Озеро Паравани|Paravani Lake, Georgia|/paravani-lake
~
imereti|იმერეთი|Imereti|Имеретия|ქუთაისი და გელათი, შემდეგ მღვიმეები და კანიონები. ბუნების ობიექტების წვდომა წინასწარ გადაამოწმე.|Kutaisi and Gelati, then caves and canyons. Check access to natural sites in advance.|Кутаиси и Гелати, затем пещеры и каньоны. Заранее проверьте доступ к природным объектам.|/regions/imereti
ქუთაისი|Kutaisi|Кутаиси|Colchis Fountain, Kutaisi, Georgia|/regions/imereti
გელათის მონასტერი|Gelati Monastery|Монастырь Гелати|Gelati Monastery, Georgia|https://whc.unesco.org/en/list/710
პრომეთეს მღვიმე|Prometheus Cave|Пещера Прометея|Prometheus Cave, Kumistavi, Georgia|/prometheus-cave
სათაფლიის ნაკრძალი|Sataplia Nature Reserve|Заповедник Сатаплия|Sataplia Nature Reserve, Georgia|/sataplia-cave-and-nature-reserve
ოკაცეს კანიონი|Okatse Canyon|Каньон Окаце|Okatse Canyon Visitor Centre, Georgia|/okatse-canyon
~
racha-lechkhumi-kvemo-svaneti|რაჭა-ლეჩხუმი და ქვემო სვანეთი|Racha–Lechkhumi and Kvemo Svaneti|Рача-Лечхуми и Нижняя Сванетия|შაორი, ნიკორწმინდა და ამბროლაური ერთი მიმართულებაა; ცაგერი და ლენტეხი ცალკე გასვლებად დაგეგმე.|Shaori, Nikortsminda and Ambrolauri form one outing; plan Tsageri and Lentekhi separately.|Шаори, Никорцминда и Амбролаури можно объединить. Цагери и Лентехи лучше планировать как отдельные поездки.|/regions/racha-lechkhumi
შაორის წყალსაცავი|Shaori Reservoir|Шаорское водохранилище|Shaori Reservoir, Georgia|/shaori-lake
ნიკორწმინდის ტაძარი|Nikortsminda Cathedral|Собор Никорцминда|Nikortsminda Cathedral, Georgia|/villages/nikortsminda
ამბროლაური|Ambrolauri|Амбролаури|Ambrolauri, Georgia|/regions/racha-lechkhumi
ცაგერი|Tsageri|Цагери|Tsageri, Georgia|/regions/racha-lechkhumi
ლენტეხი|Lentekhi|Лентехи|Lentekhi, Georgia|/regions/racha-lechkhumi
~
samegrelo-zemo-svaneti|სამეგრელო-ზემო სვანეთი|Samegrelo–Zemo Svaneti|Самегрело — Верхняя Сванетия|ზუგდიდი, ნოქალაქევი და მარტვილი სამეგრელოშია; მესტიისა და უშგულისთვის სეზონური გზები გადაამოწმე და ცალკე დრო გამოყავი.|Zugdidi, Nokalakevi and Martvili are in Samegrelo; allow separate time for Mestia and Ushguli and check seasonal roads.|Зугдиди, Нокалакеви и Мартвили находятся в Самегрело. На Местию и Ушгули выделите отдельное время и проверьте сезонные дороги.|/regions/samegrelo-zemo-svaneti
დადიანების სასახლე|Dadiani Palace, Zugdidi|Дворец Дадиани, Зугдиди|Dadiani Palace Museum, Zugdidi, Georgia|/cities-towns/zugdidi
ნოქალაქევი|Nokalakevi Museum-Reserve|Музей-заповедник Нокалакеви|Nokalakevi Museum Reserve, Georgia|/regions/samegrelo-zemo-svaneti
მარტვილის კანიონი|Martvili Canyon|Каньон Мартвили|Martvili Canyon, Georgia|/martvili-canyon
მესტია|Mestia|Местиа|Svaneti Museum of History and Ethnography, Mestia, Georgia|/regions/samegrelo-zemo-svaneti
უშგული|Ushguli|Ушгули|Ushguli, Georgia|/villages/ushguli
~
guria|გურია|Guria|Гурия|ოზურგეთი და შემოქმედი, შემდეგ ურეკის სანაპირო; ბახმაროს მთის გზის მდგომარეობა გადაამოწმე.|Visit Ozurgeti and Shemokmedi, then the Ureki coast. Check conditions on the mountain road to Bakhmaro.|Озургети и Шемокмеди, затем побережье Уреки. Проверьте состояние горной дороги в Бахмаро.|/regions/guria
ოზურგეთი|Ozurgeti|Озургети|Ozurgeti, Georgia|/cities-towns/ozurgeti
შემოქმედის მონასტერი|Shemokmedi Monastery|Монастырь Шемокмеди|Shemokmedi Monastery, Georgia|/regions/guria
ურეკი|Ureki|Уреки|Ureki Beach, Georgia|/regions/guria
ბახმარო|Bakhmaro|Бахмаро|Bakhmaro, Georgia|/regions/guria
~
adjara|აჭარის ავტონომიური რესპუბლიკა|Autonomous Republic of Adjara|Автономная Республика Аджария|ბათუმი და გონიო სანაპირო გასვლაა; მტირალასა და მახუნცეთისთვის ამინდი და ბილიკები გადაამოწმე.|Pair coastal Batumi and Gonio; check weather and paths for Mtirala and Makhuntseti.|Батуми и Гонио — поездка по побережью. Для Мтиралы и Махунцети проверьте погоду и состояние троп.|/regions/ajara
ძველი ბათუმი|Old Batumi|Старый Батуми|Europe Square, Batumi, Georgia|/regions/ajara
გონიოს ციხე|Gonio-Apsaros Fortress|Крепость Гонио-Апсарос|Gonio Fortress, Georgia|/gonio-apsaros-fortress
მტირალას ეროვნული პარკი|Mtirala National Park|Национальный парк Мтирала|Mtirala National Park Visitor Centre, Georgia|/mtirala-national-park
მახუნცეთის ჩანჩქერი|Makhuntseti Waterfall|Водопад Махунцети|Makhuntseti Waterfall, Georgia|/makhuntseti-waterfall
~
abkhazia|აფხაზეთის ავტონომიური რესპუბლიკა|Autonomous Republic of Abkhazia|Автономная Республика Абхазия|მხოლოდ საცნობარო ჩანაწერი. მარშრუტები არ არის ხელმისაწვდომი; გაეცანი ოფიციალურ სამოგზაურო გაფრთხილებებს.|Reference only. No travel routes are offered; consult official travel advice.|Только справочная информация. Маршруты не предлагаются; ознакомьтесь с официальными предупреждениями для путешественников.|https://www.gov.uk/foreign-travel-advice/georgia/regional-risks
`;
const urls = p => p.startsWith('/') ? 'https://georgia.travel' + p : p;
const langs = (ka,en,ru) => ({ka,en,ru});
window.NATIONAL_ROUTES = catalog.trim().split('\n~\n').map(section => {
 const [heading,...lines]=section.split('\n');
 const [id,ka,en,ru,ika,ien,iru,source]=heading.split('|');
 const places=lines.map(line=>{const [a,b,c,query,ref]=line.split('|');return {name:langs(a,b,c),query,source:urls(ref)}});
 return {id,name:langs(ka,en,ru),intro:langs(ika,ien,iru),source:urls(source),places};
});
})();

