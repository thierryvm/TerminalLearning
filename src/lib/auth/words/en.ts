/**
 * English words for a suggested password: everyday, 4 to 8 letters, no accent.
 * From english.txt of BIP-39 (MIT licence, https://github.com/bitcoin/bips/tree/master/bip-0039),
 * without its hard, violent or awkward words. Taking words out weakens the
 * password: suggestPassword.test.ts holds the floor.
 */
export const WORDS: readonly string[] = `
abandon ability able about above absent absorb abstract absurd access accident account accuse achieve acid acoustic
acquire across action actor actress actual adapt address adjust admit adult advance advice aerobic affair afford
afraid again agent agree ahead airport aisle alarm album alert alien alley allow almost alone alpha already also alter
always amateur amazing among amount amused analyst anchor ancient anger angle angry animal ankle announce annual
another answer antenna antique anxiety apart apology appear apple approve april arch arctic area arena argue armor
around arrange arrive arrow artefact artist artwork aspect asset assist assume asthma athlete atom attend attitude
attract auction audit august aunt author auto autumn average avocado avoid awake aware away awesome awkward axis baby
bachelor bacon badge balance balcony ball bamboo banana banner barely bargain barrel base basic basket battle beach
bean beauty because become beef before begin behave behind believe below belt bench benefit best betray better between
beyond bicycle bike bind biology bird birth bitter black blade blame blanket blast bleak bless blind blossom blouse
blue blur blush board boat body boil bone bonus book boost border boring borrow boss bottom bounce bracket brain brand
brass brave bread breeze brick bridge brief bright bring brisk broccoli broken bronze broom brother brown brush bubble
buddy budget buffalo build bulb bulk bundle bunker burden burger burst business busy buyer buzz cabbage cabin cable
cactus cake call calm camera camp canal candy canoe canvas canyon capable capital captain carbon card cargo carpet
carry cart case cash casino castle casual catalog catch category cattle caught cause caution cave ceiling celery
cement census century cereal certain chair chalk champion change chaos chapter charge chase chat cheap check cheese
chef cherry chest chicken chief child chimney choice choose chronic chuckle chunk churn cinnamon circle citizen city
civil claim clap clarify claw clay clean clerk clever click client cliff climb clinic clip clock clog close cloth
cloud clown club clump cluster clutch coach coast coconut code coffee coil coin collect color column combine come
comfort comic common company concert conduct confirm congress connect consider control convince cook cool copper copy
coral core corn correct cost cotton couch country couple course cousin cover coyote crack cradle craft cram crane
crash crater crawl crazy cream credit creek crew cricket crisp critic crop cross crouch crowd crucial cruise crumble
crunch crush crystal cube culture cupboard curious current curtain curve cushion custom cute cycle damage damp dance
daring dash daughter dawn deal debate debris decade december decide decline decorate decrease deer defense define
degree delay deliver demand demise denial dentist deny depart depend deposit depth deputy derive describe desert
design desk detail detect develop device devote diagram dial diamond diary dice diet differ digital dignity dilemma
dinner dinosaur direct dirt disagree discover dish dismiss disorder display distance divert divide dizzy doctor
document doll dolphin domain donate donkey donor door dose double dove draft dragon drama draw dream dress drift drill
drink drip drive drop drum duck dune during dust dutch duty dwarf dynamic eager eagle early earn earth easily east
easy echo ecology economy edge edit educate effort eight either elbow elder electric elegant element elephant elevator
elite else embark embody embrace emerge emotion employ empower empty enable enact endless endorse energy enforce
engage engine enhance enjoy enlist enough enrich enroll ensure enter entire entry envelope episode equal equip erase
erosion error erupt escape essay essence estate eternal ethics evidence evil evoke evolve exact example excess
exchange excite exclude excuse exercise exhaust exhibit exile exist exit exotic expand expect expire explain expose
express extend extra eyebrow fabric face faculty fade faint faith fall false fame family famous fancy fantasy farm
fashion father fatigue fault favorite feature february federal feed feel female fence festival fetch fever fiber
fiction field figure file film filter final find fine finger finish fire firm first fiscal fish fitness flag flame
flash flat flavor flee flight flip float flock floor flower fluid flush foam focus fold follow food foot force forest
forget fork fortune forum forward fossil foster found fragile frame frequent fresh friend fringe frog front frost
frown frozen fruit fuel funny furnace fury future gadget gain galaxy gallery game garage garbage garden garlic garment
gasp gate gather gauge gaze general genius genre gentle genuine gesture ghost giant gift giggle ginger giraffe girl
give glad glance glare glass glide glimpse globe gloom glory glove glow glue goat goddess gold good goose gorilla
gospel gossip govern gown grab grace grain grant grape grass gravity great green grid grit grocery group grow grunt
guard guess guide guitar habit hair half hammer hamster hand happy harbor hard harsh harvest have hawk head health
heart heavy hedgehog height hello helmet help hero hidden high hill hint hire history hobby hockey hold hole holiday
hollow home honey hood hope horn horror horse host hotel hour hover huge human humble humor hundred hungry hunt hurdle
hurry husband hybrid icon idea identify idle ignore illness image imitate immense immune impact impose improve impulse
inch include income increase index indicate indoor industry inflict inform inhale inherit initial inject inmate inner
innocent input inquiry insect inside inspire install intact interest into invest invite involve iron island isolate
issue item ivory jacket jaguar jazz jealous jeans jelly jewel join joke journey judge juice jump jungle junior junk
just kangaroo keen keep ketchup kick kidney kind kingdom kiss kitchen kite kitten kiwi knee knock know label labor
ladder lady lake lamp language laptop large later latin laugh laundry lava lawn lawsuit layer lazy leader leaf learn
leave lecture left legal legend leisure lemon lend length lens leopard lesson letter level liar liberty library
license life lift light like limb limit link lion liquid list little live lizard load loan lobster local lock logic
lonely long loop lottery loud lounge love loyal lucky luggage lumber lunar lunch luxury lyrics machine magic magnet
maid mail main major make mammal manage mandate mango mansion manual maple marble march margin marine market marriage
mask mass master match material math matrix matter maximum maze meadow mean measure meat mechanic medal media melody
melt member memory mention menu mercy merge merit merry mesh message metal method middle midnight milk million mimic
mind minimum minor minute miracle mirror misery miss mistake mixed mixture mobile model modify moment monitor monkey
monster month moon moral more morning mosquito mother motion motor mountain mouse move movie much muffin mule multiply
muscle museum mushroom music must mutual myself mystery myth name napkin narrow nation nature near neck need negative
neglect neither nephew nest network neutral never news next nice night noble noise nominee noodle normal north nose
notable note nothing notice novel nuclear number nurse obey object oblige observe obtain obvious occur ocean october
odor offer office often okay olive olympic omit once onion online only open opera opinion oppose option orange orbit
orchard order ordinary organ orient original ostrich other outdoor outer output outside oval oven over owner oxygen
oyster ozone pact paddle page pair palace palm panda panel panther paper parade parent park parrot party pass patch
path patient patrol pattern pause pave payment peace peanut pear peasant pelican pencil people pepper perfect permit
person phone photo phrase physical piano picnic picture piece pigeon pilot pink pioneer pipe pitch pizza place planet
plastic plate play please pledge pluck plug plunge poem poet point polar pole police pond pony pool popular portion
position possible post potato pottery powder power practice praise predict prefer prepare present pretty prevent price
pride primary print priority private prize problem process produce profit program project promote proof property
prosper protect proud provide public pudding pull pulp pulse pumpkin puppy purchase purity purpose purse push puzzle
pyramid quality quantum quarter question quick quit quiz quote rabbit raccoon rack radar radio rail rain raise rally
ramp ranch random range rapid rare rate rather raven razor ready real reason rebuild recall receive recipe record
recycle reduce reflect reform refuse region regret regular reject relax release relief rely remain remember remind
remove render renew rent reopen repair repeat replace report require rescue resemble resist resource response result
retire retreat return reunion reveal review reward rhythm ribbon rice rich ride ridge right rigid ring ripple risk
ritual rival river road roast robot robust rocket romance roof rookie room rose rotate rough round route royal rubber
rude rule runway rural saddle sadness safe sail salad salmon salon salt salute same sample sand satisfy satoshi sauce
sausage save scale scan scatter scene scheme school science scissors scout scrap screen script scrub search season
seat second secret section security seed seek segment select sell seminar senior sense sentence series service session
settle setup seven shadow shaft shallow share shed shell sheriff shield shift shine ship shiver shock shoe shop short
shoulder shove shrimp shrug shuffle sibling side siege sight sign silent silk silly silver similar simple since sing
siren sister situate size skate sketch skill skin skirt skull slab sleep slender slice slide slight slim slogan slot
slow slush small smart smile smoke smooth snack snap sniff snow soap soccer social sock soda soft solar soldier solid
solution solve someone song soon sort soul sound soup source south space spare spatial spawn speak special speed spell
spend sphere spice spider spin spirit split spoil sponsor spoon sport spot spray spread spring square squeeze squirrel
stable stadium staff stage stairs stamp stand start state stay steak steel stem step stereo stick still sting stock
stomach stone stool story stove strategy street strike strong struggle student stuff stumble style subject submit
subway success such sudden sugar suggest suit summer sunny sunset super supply supreme sure surface surge surprise
surround survey suspect sustain swallow swamp swap swarm swear sweet swift swim swing switch sword symbol symptom
syrup system table tackle tail talent talk tank tape target task taste tattoo taxi teach team tell tenant tennis tent
term test text thank that theme then theory there they thing this thought three thrive throw thumb thunder ticket tide
tiger tilt timber time tiny tired tissue title toast today toddler together toilet token tomato tomorrow tone tongue
tonight tool tooth topic topple torch tornado tortoise toss total tourist toward tower town track trade traffic train
transfer travel tray treat tree trend trial tribe trick trigger trim trip trophy truck true truly trumpet trust truth
tube tuition tumble tuna tunnel turkey turn turtle twelve twenty twice twin twist type typical umbrella unable unaware
uncle uncover under undo unfair unfold unhappy uniform unique unit universe unknown unlock until unusual unveil update
upgrade uphold upon upper upset urban urge usage used useful useless usual utility vacant vacuum vague valid valley
valve vanish vapor various vast vault vehicle velvet vendor venture venue verb verify version very vessel veteran
viable vibrant victory video view village vintage violin virtual virus visa visit visual vital vivid vocal voice void
volcano volume vote voyage wage wagon wait walk wall walnut want warfare warm warrior wash wasp waste water wave
wealth wear weasel weather wedding weekend weird welcome west whale what wheat wheel when where whip whisper wide
width wife wild will window wing wink winner winter wire wisdom wise wish witness wolf woman wonder wood wool word
work world worry worth wrap wrist write yard year yellow young youth zebra zero zone
`.trim().split(/\s+/);
