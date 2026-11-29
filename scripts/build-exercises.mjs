// Iz kompaktnega seznama zgradi src/data/exercises.json.
// Stolpci: id | ime | primarna | sekundarne | oprema | c/i | vzorec | spodnji(1/0) | zahtevnost | izogibaj | navodila
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = `
back-squat|Počep z drogom|quads|glutes,hamstrings,lower_back|barbell|c|squat|1|3|knee,lower_back|Drog na zgornjem delu hrbta, stopala v širini ramen. Spusti boke nazaj in navzdol do vzporednice, kolena sledijo prstom, nato se potisni navzgor skozi cela stopala.
front-squat|Sprednji počep|quads|glutes,abs|barbell|c|squat|1|3|knee,wrist,lower_back|Drog na sprednjem delu ramen, komolci visoko. Trup ostane pokončen, spusti se globoko in vstani skozi pete.
leg-press|Nožna preša|quads|glutes,hamstrings|machine|c|squat|1|1|knee|Stopala v sredini plošče v širini bokov. Spuščaj, dokler spodnji del hrbta ostane na naslonjalu, nato potisni brez zaklepanja kolen.
goblet-squat|Goblet počep z ročko|quads|glutes,abs|dumbbell|c|squat|1|1|knee|Ročko drži navpično pred prsmi. Spusti se med kolena s pokončnim trupom, komolci gredo med kolena, nato vstani.
kb-goblet-squat|Goblet počep s kettlebellom|quads|glutes,abs|kettlebell|c|squat|1|1|knee|Kettlebell drži za ročaj pred prsmi. Spusti se globoko, hrbet raven, in se potisni navzgor.
hack-squat|Hack počep|quads|glutes|machine|c|squat|1|2|knee|Hrbet ob naslonjalu, stopala na sredini. Spusti se nadzorovano do globine, ki jo kolena prenesejo, in potisni nazaj.
smith-squat|Počep na Smith stroju|quads|glutes|machine|c|squat|1|1|knee|Drog na hrbtu, stopala rahlo pred drogom. Spusti se do vzporednice in vstani, trup napet.
bw-squat|Počep z lastno težo|quads|glutes|bodyweight|c|squat|1|1|knee|Roke iztegnjene naprej, stopala v širini ramen. Spusti boke do vzporednice in vstani, pete ostanejo na tleh.
band-squat|Počep z elastiko|quads|glutes|band|c|squat|1|1|knee|Stoj na elastiki, konca drži pri ramenih. Spusti se v počep in se potisni navzgor proti uporu elastike.
deadlift|Mrtvi dvig|hamstrings|glutes,lower_back,upper_back,forearms|barbell|c|hinge|1|3|lower_back|Drog nad sredino stopal. Primi ga v širini ramen, hrbet raven, prsi naprej. Dvigni s potiskom nog v tla in iztegom bokov, drog drsi ob nogah.
trap-bar-deadlift|Mrtvi dvig s šestkotnim drogom|hamstrings|glutes,quads,upper_back|barbell|c|hinge|1|2|lower_back|Stoj v sredini droga, primi ročaje ob bokih. Hrbet raven, potisni tla stran in vstani do polnega izteka bokov.
romanian-deadlift|Romunski mrtvi dvig|hamstrings|glutes,lower_back|barbell|c|hinge|1|2|lower_back|Začni stoje z drogom. Kolena rahlo pokrčena, boke potiskaj nazaj, drog drsi ob stegnih do sredine goleni, nato se vrni z iztegom bokov.
db-romanian-deadlift|Romunski mrtvi dvig z ročkama|hamstrings|glutes|dumbbell|c|hinge|1|1|lower_back|Ročki pred stegni. Boke potisni nazaj z ravnim hrbtom, dokler ne začutiš raztega zadnje lože, nato iztegni boke.
single-leg-rdl|Enonožni romunski mrtvi dvig|hamstrings|glutes,abs|dumbbell|c|hinge|1|2||Stoj na eni nogi z ročko v nasprotni roki. Nagni trup naprej, prosta noga gre nazaj, boki ostanejo vodoravni. Vrni se počasi.
hip-thrust|Potisk bokov z drogom|glutes|hamstrings|barbell|c|hinge|1|2||Zgornji del hrbta na klopi, drog na bokih z blazinico. Potisni boke navzgor do ravne črte kolena–ramena, na vrhu stisni zadnjico.
db-hip-thrust|Potisk bokov z ročko|glutes|hamstrings|dumbbell|c|hinge|1|1||Hrbet na klopi, ročka na bokih. Potisni boke navzgor, brada rahlo spuščena, na vrhu za sekundo zadrži.
glute-bridge|Glutealni most|glutes|hamstrings|bodyweight|c|hinge|1|1||Leži na hrbtu, stopala blizu zadnjice. Dvigni boke, stisni zadnjico in se počasi spusti.
band-glute-bridge|Glutealni most z elastiko|glutes|hamstrings|band|c|hinge|1|1||Elastika čez boke, konca pod rokama na tleh. Dvigni boke proti uporu in na vrhu zadrži.
kb-swing|Zamah s kettlebellom|glutes|hamstrings,lower_back,abs|kettlebell|c|hinge|1|2|lower_back|Kettlebell zamahni med noge z ravnim hrbtom, nato eksplozivno iztegni boke, da se dvigne do višine prsi. Roke so le vrvi.
good-morning|Dobro jutro z drogom|hamstrings|lower_back,glutes|barbell|c|hinge|1|3|lower_back|Drog na hrbtu, kolena rahlo pokrčena. Nagni se naprej z boki nazaj do vodoravnega trupa in se vrni.
back-extension|Iztegovanje hrbta na klopi|lower_back|glutes,hamstrings|machine|c|hinge|1|1||Boki na blazini, telo v ravni črti. Spusti trup naprej in se dvigni do ravne linije, brez prekomernega usločenja.
cable-pull-through|Potegi med nogami na škripcu|glutes|hamstrings|cable|c|hinge|1|1||Obrnjen stran od škripca, vrv med nogami. Boke potisni nazaj, nato jih iztegni in stisni zadnjico.
walking-lunge|Hoja v izpadnih korakih|quads|glutes,hamstrings|dumbbell|c|lunge|1|2|knee|Z ročkama ob telesu stopi daleč naprej in spusti zadnje koleno skoraj do tal. Potisni se naprej v naslednji korak.
reverse-lunge|Izpadni korak nazaj z ročkama|quads|glutes|dumbbell|c|lunge|1|1|knee|Stopi z eno nogo nazaj in spusti zadnje koleno proti tlom. Vrni se s potiskom sprednje pete.
bulgarian-split-squat|Bolgarski počep|quads|glutes|dumbbell|c|lunge|1|2|knee|Zadnja noga na klopi, sprednja dovolj naprej. Spusti se navpično, dokler sprednje stegno ni vzporedno, in se potisni navzgor.
step-up|Stopanje na klop|quads|glutes|dumbbell|c|lunge|1|1|knee|Celotno stopalo na klop, z ročkama v rokah. Dvigni se s sprednjo nogo brez odriva zadnje in se počasi spusti.
bw-reverse-lunge|Izpadni korak nazaj z lastno težo|quads|glutes|bodyweight|c|lunge|1|1|knee|Roke na bokih. Stopi nazaj, spusti koleno proti tlom in se vrni na začetek.
split-squat|Statični izpadni korak|quads|glutes|bodyweight|c|lunge|1|1|knee|Stopala v razkoraku, spuščaj zadnje koleno navpično proti tlom in se dvigni, stopala ostanejo na mestu.
barbell-lunge|Izpadni korak z drogom|quads|glutes,hamstrings|barbell|c|lunge|1|3|knee|Drog na hrbtu. Stopi naprej, spusti zadnje koleno skoraj do tal in se vrni. Trup pokončen.
lateral-lunge|Stranski izpadni korak|quads|glutes|bodyweight|c|lunge|1|2|knee|Stopi široko v stran, boke potisni nazaj nad pokrčeno nogo, druga ostane iztegnjena. Vrni se na sredino.
bench-press|Potisk s prsi z drogom|chest|triceps,shoulders|barbell|c|push_h|0|3|shoulder|Leži na klopi, lopatice stisnjene. Drog spusti do spodnjega dela prsi s komolci pod kotom ~45° in ga potisni navzgor.
db-bench-press|Potisk s prsi z ročkama|chest|triceps,shoulders|dumbbell|c|push_h|0|2||Leži na klopi z ročkama nad prsmi. Spusti ju ob prsih z nadzorom in potisni navzgor ter rahlo skupaj.
incline-db-press|Potisk na poševni klopi z ročkama|chest|shoulders,triceps|dumbbell|c|push_h|0|2||Klop na 30°. Ročki spusti do zgornjega dela prsi in potisni navzgor.
incline-bench-press|Potisk na poševni klopi z drogom|chest|shoulders,triceps|barbell|c|push_h|0|3|shoulder|Klop na 30°, drog spusti do zgornjega dela prsi in ga potisni nazaj nad ramena.
machine-chest-press|Potisk s prsi na stroju|chest|triceps,shoulders|machine|c|push_h|0|1||Ročaji v višini sredine prsi. Potisni naprej brez zaklepanja komolcev in se počasi vrni.
push-up|Sklece|chest|triceps,shoulders,abs|bodyweight|c|push_h|0|2|wrist|Dlani malo širše od ramen, telo v ravni črti. Spusti prsi skoraj do tal in se potisni navzgor.
incline-push-up|Sklece z rokami na povišanem|chest|triceps,shoulders|bodyweight|c|push_h|0|1|wrist|Dlani na klopi ali mizi. Telo ravno, spusti prsi do roba in se potisni nazaj.
dips|Potiski na bradlji|chest|triceps,shoulders|machine|c|push_h|0|3|shoulder|Na bradlji se rahlo nagni naprej, spusti se, dokler so nadlakti vzporedne s tlemi, in se potisni navzgor.
band-chest-press|Potisk s prsi z elastiko|chest|triceps|band|c|push_h|0|1||Elastika za hrbtom v višini prsi. Potisni roki naprej do izteka in se počasi vrni.
overhead-press|Potisk nad glavo z drogom|shoulders|triceps,upper_back,abs|barbell|c|push_v|0|3|shoulder,lower_back|Stoje, drog na sprednjih ramenih. Stisni zadnjico in trebuh, potisni drog navpično nad glavo in glavo potisni skozi roke.
db-shoulder-press|Potisk nad glavo z ročkama|shoulders|triceps|dumbbell|c|push_v|0|2|shoulder|Sede ali stoje, ročki v višini ramen. Potisni navzgor, dokler roki nista iztegnjeni, in se počasi spusti.
machine-shoulder-press|Potisk nad glavo na stroju|shoulders|triceps|machine|c|push_v|0|1|shoulder|Ročaji v višini ramen. Potisni navzgor brez usločenja hrbta in se nadzorovano vrni.
arnold-press|Arnoldov potisk|shoulders|triceps|dumbbell|c|push_v|0|2|shoulder|Začni z dlanmi proti sebi pred obrazom. Med potiskom navzgor zavrti dlani naprej, pri spuščanju nazaj.
landmine-press|Enoročni potisk z drogom v kotu|shoulders|chest,triceps,abs|barbell|c|push_v|0|2||En konec droga v kotu, drugega drži pri rami. Potisni navzgor in naprej, trup ostane stabilen.
pike-push-up|Sklece v piki|shoulders|triceps|bodyweight|c|push_v|0|2|shoulder,wrist|Boki visoko, telo v obliki obrnjenega V. Spusti glavo proti tlom med dlani in se potisni nazaj.
band-overhead-press|Potisk nad glavo z elastiko|shoulders|triceps|band|c|push_v|0|1|shoulder|Stoj na elastiki, ročaja pri ramenih. Potisni navzgor do izteka in se vrni.
kb-press|Potisk nad glavo s kettlebellom|shoulders|triceps,abs|kettlebell|c|push_v|0|2|shoulder|Kettlebell na podlakti pri rami. Potisni navpično navzgor, zapestje ravno, in se počasi spusti.
barbell-row|Veslanje z drogom|upper_back|lats,biceps,lower_back|barbell|c|pull_h|0|3|lower_back|Nagnjen naprej do ~45°, hrbet raven. Povleci drog proti trebuhu, stisni lopatice in ga nadzorovano spusti.
db-row|Enoročno veslanje z ročko|lats|upper_back,biceps|dumbbell|c|pull_h|0|1||Ena roka in koleno na klopi. Povleci ročko proti boku, komolec ob telesu, in jo spusti do izteka.
seated-cable-row|Veslanje sede na škripcu|upper_back|lats,biceps|cable|c|pull_h|0|1||Sedi pokončno, povleci ročaj proti trebuhu, stisni lopatice, nato iztegni roke brez zaokrožanja hrbta.
chest-supported-row|Veslanje s podporo prsi|upper_back|lats,biceps|machine|c|pull_h|0|1||Prsi na blazini. Povleci ročaje nazaj, komolci ob telesu, in se počasi vrni.
t-bar-row|Veslanje s T-drogom|upper_back|lats,biceps,lower_back|barbell|c|pull_h|0|2|lower_back|Nagnjen naprej z ravnim hrbtom, povleci ročaj proti prsim in ga spusti nadzorovano.
inverted-row|Obrnjeno veslanje|upper_back|lats,biceps,abs|bodyweight|c|pull_h|0|2||Pod nizkim drogom ali robom trdne mize, telo ravno. Povleci prsi do droga in se spusti.
band-row|Veslanje z elastiko|upper_back|lats,biceps|band|c|pull_h|0|1||Elastika pritrjena pred tabo v višini prsi. Povleci ročaja k telesu in stisni lopatice.
kb-row|Veslanje s kettlebellom|lats|upper_back,biceps|kettlebell|c|pull_h|0|1||Opora z eno roko, kettlebell povleci proti boku in ga počasi spusti.
pull-up|Zgibi|lats|biceps,upper_back|pullup_bar|c|pull_v|0|3||Primi drog nekoliko širše od ramen z dlanmi stran od sebe. Povleci se, dokler brada ni nad drogom, in se spusti do iztegnjenih rok.
chin-up|Zgibi s podprijemom|lats|biceps|pullup_bar|c|pull_v|0|3||Dlani obrnjene proti sebi v širini ramen. Povleci se do brade nad drogom in se počasi spusti.
lat-pulldown|Poteg na škripcu do prsi|lats|biceps,upper_back|cable|c|pull_v|0|1||Primi drog širše od ramen, povleci ga do zgornjega dela prsi s prsmi naprej in ga počasi vrni.
close-grip-pulldown|Ozki poteg na škripcu|lats|biceps|cable|c|pull_v|0|1||Ozek ročaj z dlanmi druga proti drugi. Povleci do prsi, komolci ob telesu.
assisted-pull-up|Zgibi s pomočjo stroja|lats|biceps,upper_back|machine|c|pull_v|0|1||Koleni na blazini stroja, ki odšteje del teže. Povleci se nad drog in se počasi spusti.
band-pull-up|Zgibi z elastiko|lats|biceps,upper_back|pullup_bar|c|pull_v|0|1||Elastiko zavij čez drog in vanjo postavi koleno ali stopalo. Izvedi zgib s pomočjo elastike.
band-pulldown|Poteg z elastiko navzdol|lats|biceps|band|c|pull_v|0|1||Elastika pritrjena visoko. Klečé povleci ročaja navzdol do ramen in stisni lopatice navzdol.
plank|Deska|abs|lower_back,shoulders|bodyweight|c|core|0|1||Podlakti pod rameni, telo v ravni črti od glave do pet. Stisni trebuh in zadnjico. Ponovitve = sekunde/5.
side-plank|Stranska deska|abs|glutes|bodyweight|c|core|0|1||Na podlakti in boku stopal, boki dvignjeni v ravni črti. Zadrži, nato zamenjaj stran.
dead-bug|Mrtvi hrošč|abs||bodyweight|c|core|0|1||Leži na hrbtu, roke in kolena navzgor. Počasi iztegni nasprotno roko in nogo, spodnji del hrbta ostane na tleh.
bird-dog|Ptič-pes|abs|lower_back,glutes|bodyweight|c|core|0|1||Na vseh štirih iztegni nasprotno roko in nogo v ravno linijo, zadrži in zamenjaj.
hollow-hold|Votli položaj|abs||bodyweight|c|core|0|2||Leži na hrbtu, dvigni ramena in noge od tal, spodnji del hrbta pritisnjen ob tla. Zadrži.
hanging-knee-raise|Dvig kolen v visenju|abs||pullup_bar|c|core|0|2||Visi na drogu in dvigni kolena proti prsim s podvihom medenice, brez zamahovanja.
cable-crunch|Trebušnjaki na škripcu|abs||cable|c|core|0|1||Kleče pred škripcem, vrv ob glavi. Zvij trup navzdol proti kolenom s trebušnimi mišicami.
pallof-press|Pallof potisk z elastiko|abs||band|c|core|0|1||Bočno ob pritrjeni elastiki, roki pred prsmi. Potisni naprej in upri se zasuku trupa.
russian-twist|Ruski zasuk|abs||bodyweight|c|core|0|1||Sedi s pokrčenimi koleni, trup nagni nazaj do ~45°, stopala lahko dvigneš. Z rokama ali utežjo se zasukaj levo in desno; zasuk naj pride iz trupa, ne le iz rok. Ena ponovitev = obe strani.
farmer-carry|Kmečka hoja|forearms|abs,upper_back|dumbbell|c|core|0|1||Težki ročki ob telesu, ramena nazaj. Hodi s kratkimi koraki in pokončnim trupom. Ponovitve = koraki/10.
db-curl|Upogib z ročkama|biceps|forearms|dumbbell|i|isolation|0|1||Komolci ob telesu, dvigni ročki do ramen z rotacijo dlani navzgor in ju počasi spusti.
barbell-curl|Upogib z drogom|biceps|forearms|barbell|i|isolation|0|2|wrist|Drog v podprijemu v širini ramen. Dvigni ga s komolci ob telesu in spusti brez zamaha.
hammer-curl|Kladivni upogib|biceps|forearms|dumbbell|i|isolation|0|1||Dlani obrnjene druga proti drugi. Dvigni ročki do ramen in počasi spusti.
incline-db-curl|Upogib na poševni klopi z ročkama|biceps|forearms|dumbbell|i|isolation|0|1||Klop na 45–60°, roki visita navpično ob telesu. Dvigni ročki brez premikanja komolcev naprej in ju počasi spusti do polnega izteka. Poudari dolgo glavo bicepsa.
ez-bar-curl|Upogib z EZ palico|biceps|forearms|barbell|i|isolation|0|1||Primi EZ palico na notranjih zavojih, komolci ob telesu. Dvigni do ramen brez zamaha in počasi spusti. Zapestja so manj obremenjena kot pri ravnem drogu.
cable-curl|Upogib na škripcu|biceps||cable|i|isolation|0|1||Nizek škripec, ročaj v podprijemu. Dvigni do ramen, komolci mirujejo.
band-curl|Upogib z elastiko|biceps||band|i|isolation|0|1||Stoj na elastiki, dvigni ročaja do ramen in ju počasi spusti.
triceps-pushdown|Iztegovanje rok na škripcu|triceps||cable|i|isolation|0|1||Komolci ob telesu, potisni ročaj navzdol do izteka in ga počasi vrni do 90°.
overhead-triceps-extension|Iztegovanje nad glavo z ročko|triceps||dumbbell|i|isolation|0|1|shoulder|Ročko drži z obema rokama nad glavo, spusti jo za glavo in iztegni roke.
skull-crusher|Francoski potisk z drogom|triceps||barbell|i|isolation|0|2|wrist|Leže na klopi, drog nad čelom. Pokrči komolce, da gre drog proti čelu, in iztegni.
bench-dip|Potiski s klopi|triceps|shoulders|bodyweight|i|isolation|0|1|shoulder,wrist|Dlani na robu klopi za sabo, spusti boke s pokrčenjem komolcev do 90° in se potisni nazaj.
band-pushdown|Iztegovanje rok z elastiko|triceps||band|i|isolation|0|1||Elastika pritrjena visoko, komolci ob telesu. Potisni navzdol do izteka.
lateral-raise|Odročenje z ročkama|shoulders||dumbbell|i|isolation|0|1||Rahlo pokrčene roke dvigni v stran do višine ramen in jih počasi spusti.
cable-lateral-raise|Odročenje na škripcu|shoulders||cable|i|isolation|0|1||Nizek škripec ob boku, z nasprotno roko dvigni ročaj v stran do višine ramen.
band-lateral-raise|Odročenje z elastiko|shoulders||band|i|isolation|0|1||Stoj na elastiki, dvigni roki v stran do višine ramen.
face-pull|Poteg k obrazu|rear_delts|upper_back|cable|i|isolation|0|1||Vrv v višini oči. Povleci proti obrazu, komolci visoko, in na koncu zavrti roke navzven.
rear-delt-fly|Zadnje odročenje v predklonu|rear_delts|upper_back|dumbbell|i|isolation|0|1||V predklonu z ravnim hrbtom dvigni ročki v stran z rahlo pokrčenimi komolci.
band-pull-apart|Raztezanje elastike|rear_delts|upper_back|band|i|isolation|0|1||Elastika pred prsmi, roki iztegnjeni. Raztegni jo do prsi s stiskom lopatic.
db-shrug|Dvigovanje ramen z ročkama|upper_back|forearms|dumbbell|i|isolation|0|1||Ročki ob telesu, dvigni ramena proti ušesom, zadrži in spusti.
straight-arm-pulldown|Poteg z iztegnjenimi rokami|lats||cable|i|isolation|0|1||Pred visokim škripcem z iztegnjenimi rokami potisni drog navzdol do stegen, lopatice navzdol.
cable-fly|Križanje na škripcu|chest|shoulders|cable|i|isolation|0|1||Ročaja iz visokih škripcev povleci v loku pred prsi in se počasi vrni.
db-fly|Razpiranje z ročkama|chest||dumbbell|i|isolation|0|1|shoulder|Leže na klopi, rahlo pokrčene roke spusti v loku v stran in ju vrni nad prsi.
pec-deck|Metuljček na stroju|chest||machine|i|isolation|0|1||Komolci v višini ramen, stisni ročaja skupaj pred prsmi in se počasi vrni.
leg-extension|Iztegovanje nog na stroju|quads||machine|i|isolation|1|1|knee|Iztegni noge do vodoravne, na vrhu zadrži in počasi spusti.
leg-curl|Upogibanje nog na stroju|hamstrings||machine|i|isolation|1|1||Pete povleci proti zadnjici in jih nadzorovano vrni.
sliding-leg-curl|Drsno upogibanje nog|hamstrings|glutes|bodyweight|i|isolation|1|2||Leže na hrbtu z dvignjenimi boki, pete na krpi. Povleci pete k zadnjici in jih potisni nazaj.
db-leg-curl|Upogibanje nog z ročko|hamstrings||dumbbell|i|isolation|1|2||Leže na trebuhu na klopi, ročko med stopali. Pokrči kolena in počasi spusti.
standing-calf-raise|Dvig na prste na stroju|calves||machine|i|isolation|1|1||Ramena pod blazinami, prsti na robu. Dvigni se čim višje in se spusti v poln razteg.
seated-calf-raise|Dvig na prste sede|calves||machine|i|isolation|1|1||Kolena pod blazino, dvigni pete čim višje in jih spusti pod rob.
db-calf-raise|Dvig na prste z ročko|calves||dumbbell|i|isolation|1|1||Z ročko v roki stoj na robu stopnice, dvigni se na prste in se počasi spusti.
bw-calf-raise|Dvig na prste|calves||bodyweight|i|isolation|1|1||Stoj na robu stopnice, dvigni se na prste, zadrži in spusti pete pod rob.
cable-kickback|Odnoženje nazaj na škripcu|glutes||cable|i|isolation|1|1||Manšeta na gležnju, z iztegnjeno nogo potisni nazaj in stisni zadnjico.
hip-abduction|Odmikanje nog na stroju|glutes||machine|i|isolation|1|1||Sede razpri kolena proti blazinam in se počasi vrni.
band-lateral-walk|Stranska hoja z elastiko|glutes||band|i|isolation|1|1||Elastika nad koleni, rahel počep. Stopaj v stran z napeto elastiko.
`;

const rows = SRC.trim().split('\n').map((l) => l.split('|'));
const list = rows.map((r) => {
  if (r.length !== 11) throw new Error('Napačna vrstica: ' + r[0]);
  const [id, name, primary, secondary, equipment, type, pattern, lower, diff, avoid, instructions] = r;
  return {
    id,
    name,
    primaryMuscle: primary,
    secondaryMuscles: secondary ? secondary.split(',') : [],
    equipment,
    type: type === 'c' ? 'compound' : 'isolation',
    pattern,
    isLower: lower === '1',
    difficulty: Number(diff),
    avoidFor: avoid ? avoid.split(',') : [],
    instructions,
    alternatives: [],
  };
});

const ids = new Set();
for (const e of list) {
  if (ids.has(e.id)) throw new Error('Podvojen id ' + e.id);
  ids.add(e.id);
}

// Zamenjave: do 3 vaje z istim vzorcem (pri izolacijskih z isto mišico), najprej z drugačno opremo.
for (const e of list) {
  const same = list.filter(
    (o) => o.id !== e.id && o.pattern === e.pattern && (e.pattern !== 'isolation' || o.primaryMuscle === e.primaryMuscle),
  );
  same.sort((a, b) => (a.equipment === e.equipment) - (b.equipment === e.equipment) || Math.abs(a.difficulty - e.difficulty) - Math.abs(b.difficulty - e.difficulty));
  e.alternatives = same.slice(0, 3).map((o) => o.id);
}

// Potrebna oprema (za izbiro opreme doma). Skupine: vse morajo biti izpolnjene, znotraj skupine zadošča ena.
const BASE_REQ = {
  bodyweight: [],
  band: [['band']],
  dumbbell: [['dumbbell']],
  kettlebell: [['kettlebell']],
  barbell: [['barbell']],
  pullup_bar: [['pullup_bar']],
  machine: [['machine']],
  cable: [['cable']],
};
const NEEDS_RACK = ['back-squat', 'front-squat', 'bench-press', 'incline-bench-press', 'overhead-press', 'good-morning', 'barbell-lunge'];
const NEEDS_BENCH = ['bench-press', 'incline-bench-press', 'db-bench-press', 'incline-db-press', 'hip-thrust', 'db-hip-thrust', 'skull-crusher', 'db-fly', 'db-leg-curl'];
const OVERRIDE = {
  dips: [['dip_station']],
  'band-pull-up': [['pullup_bar'], ['band']],
  'hanging-knee-raise': [['pullup_bar', 'wall_bars']],
};
const TIMED = ['plank', 'side-plank', 'hollow-hold'];
// Enonožne/enoročne vaje: ne pod 6 ponovitev (stabilnost, čas pod obremenitvijo na stran)
const UNILATERAL = ['single-leg-rdl', 'walking-lunge', 'reverse-lunge', 'bulgarian-split-squat', 'step-up', 'bw-reverse-lunge', 'split-squat', 'barbell-lunge', 'lateral-lunge', 'db-row', 'kb-row', 'landmine-press', 'kb-press'];
for (const e of list) {
  if (UNILATERAL.includes(e.id)) e.unilateral = true;
  if (TIMED.includes(e.id)) {
    e.timed = true;
    e.instructions = e.instructions.replace(/ Ponovitve = sekunde\/5\./, '');
  }
  let req = OVERRIDE[e.id] ?? BASE_REQ[e.equipment].map((g) => [...g]);
  if (NEEDS_RACK.includes(e.id)) req.push(['rack']);
  if (NEEDS_BENCH.includes(e.id)) req.push(['bench']);
  e.requires = req;
}

// Slike izvedbe (free-exercise-db, javna domena): začetni in končni položaj
const images = JSON.parse(readFileSync(new URL('./exercise-images.json', import.meta.url), 'utf8'));
for (const e of list) {
  const m = images[e.id];
  if (m) {
    e.images = [`img/ex/${e.id}-0.jpg`, `img/ex/${e.id}-1.jpg`];
    if (m[1]) e.imageApprox = true;
  }
}

writeFileSync(new URL('../src/data/exercises.json', import.meta.url), JSON.stringify(list, null, 2) + '\n');
console.log(`exercises.json: ${list.length} vaj`);
