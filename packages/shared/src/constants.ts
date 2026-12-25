// Visual vocabulary understood by Remotion template.
// When adding new backgrounds/characters in packages/video, add them here too
// so Director agent can use them.

export const BACKGROUNDS = [
  'bedroom-night',
  'bedroom-storm',
  'house-front',
  'night-storm',
  'living-room',
  'rainy-window',
  'garden',
  'bee-garden',
  'honeycomb',
  'mosque',
  'kitchen',
  'night-sky',
  'desert',
  'ocean',
  'mountain',
  'dawn',
  'school',
  'school-gate',
  'school-yard',
  'school-canteen',
  'yard',
  'yard-evening',
  'library',
  'ablution',
  'inside-mosque',
  'playground',
  'market',
  'store',
] as const;

/** Additional mood animations on top of background (used in memorization videos). */
export const MOODS = ['rain', 'stars', 'birds', 'light', 'leaves', 'butterflies'] as const;

/** Agents that can be chatted with on Chat page (id same as Kantor 3D employees). */
export const CHAT_AGENTS = ['manajer', 'riset', 'penulis', 'reviewer', 'sutradara', 'channel'] as const;

/** Content type: story (script + characters) or memorization (Quranic recitation). */
export const CONTENT_TYPES = ['story', 'memorization', 'compilation'] as const;

export const CHARACTERS = ['mamas', 'mother', 'mochi', 'friend', 'man', 'woman', 'teacher'] as const;
/**
 * Other grown-ups for extra roles and the people around the family: a man and a woman (neighbours, sellers, a
 * friend's parents) and a teacher at school. They do the simple things only (see EXTRA_ADULT_ACTIONS).
 */
export const EXTRA_ADULTS = ['man', 'woman', 'teacher'] as const;

/**
 * How characters' faces are drawn: 'faceless' (no eyes, nose or mouth, only rosy cheeks; feelings show through
 * the body and the effects above the head) or 'faces'. Faceless is the channel default.
 */
export const FACE_STYLES = ['faceless', 'faces'] as const;
export const DEFAULT_FACE_STYLE: (typeof FACE_STYLES)[number] = 'faceless';
export const FACE_STYLE_LABEL: Record<(typeof FACE_STYLES)[number], string> = {
  faceless: 'Tanpa wajah (faceless): tanpa mata, hidung & mulut',
  faces: 'Berwajah: mata, alis, hidung & mulut',
};

export const EXPRESSIONS = ['happy', 'sad', 'thinking', 'surprised', 'calm', 'crying'] as const;

/** Small items that characters can hold (can also be placed in scene). */
export const HELD_ITEMS = ['quran', 'apple', 'banana', 'date', 'cake', 'chocolate-cake', 'milk-glass', 'ball', 'toy-car', 'toy-elephant', 'doll', 'book', 'flower', 'honey-jar'] as const;

/** Supporting props in scene (placed on floor/small table around characters). */
export const SCENE_PROPS = [
  ...HELD_ITEMS,
  'fruit-plate',
  'rice-plate',
  'fruit-basket',
  'building-blocks',
  'toy-box',
  'potted-tree',
  'prayer-mat',
  'quran-stand',
  'pillow',
] as const;

/**
 * Character action in one scene. Mamas/Mother: holding (item), reading-quran, praying, eating (item),
 * playing (ball/toy). Mochi: sleeping (at the foot of the bed in bedroom-night), playing (yarn, or ball),
 * circling (walks around the legs of Mamas, or Mother when Mamas isn't shown), falling (sleeping at the foot
 * of the bed, a pillow drops on it and it tumbles to the floor, dizzy; bedroom backgrounds only).
 * approaching (Mochi walks slowly up to Mamas, or the friend; a child or Mother walks up to the first other person in
 * the scene), licking (licks the cheek of the child carrying it).
 * Children only: wearing-backpack (school bag on the back; arms stay free), hugging-knees (sits hugging the
 * knees, on the bed in the bedrooms), carrying-cat (holds Mochi in the arms). Mother only: hugging (hugs the child).
 * Anyone but Mochi: opening-door (opens the front door of the house; house-front only).
 * Children only: craving (+ heldItem food, default chocolate-cake): amazed by a treat in front of them and
 * eager to eat it: star eyes, hands under the chin, little hops, licking the lips.
 * Children only: hiding-under-blanket (sits wrapped in a blanket from head to toe, only the eyes peeking out;
 * on the bed in the bedrooms).
 * Children only: blocks-collapsing (a block tower beside the child wobbles, then slowly topples, the blocks
 * landing scattered on the carpet; the child watches it).
 * Anyone but Mochi: shouting (hands cupped around the wide-open mouth, calling out towards the window).
 * Everyone: startled (jumps with fright, then trembles), e.g. at a thunderclap.
 * Mamas only: scratching-head (puzzled: tilts the head and scratches the side of his cap with one hand).
 * Mamas only: sleeping-in-bed (asleep on his right side, eyes closed, tucked in up to the chest, breathing slowly;
 * on the bed in the bedrooms).
 * Mamas only: falling-asleep (lies on his right side in bed, the eyes slowly drooping shut, breathing slowly, then
 * sound asleep with a small smile while little "z"s float up; on the bed in the bedrooms).
 * Mamas only: rolling-in-bed (lies awake in bed and restlessly rolls slowly to the left, to the right, then onto
 * his tummy; on the bed in the bedrooms).
 * Mamas only: stacking-blocks (sits cross-legged on a play carpet, picking up toy blocks one by one and slowly
 * stacking them into a tall tower).
 * Mother only: turning-on-flashlight (raises a small flashlight, presses its button, and a warm yellow beam fades
 * in, pointed gently at Mamas).
 * Mother only: drying-face-with-towel (kneels at Mamas's height, Mamas at her right, and softly pats his face dry
 * with a small towel).
 * Mochi only: hiding-under-sofa (trots to a sofa and slips under it; only its orange tail sticks out, trembling gently).
 * Mochi only: hiding-behind-sofa (hops slowly behind a sofa and hides; only its fluffy tail pokes up over the
 * backrest, swaying gently).
 * Mamas only: doing-wudhu (does wudhu at a small tap, slowly and in order: washes the hands, rinses the mouth,
 * washes the face with both palms, then lifts and washes the feet; the tap and its water are drawn with him).
 * Mochi only: hiding-behind-pillow (startled, creeps slowly and low behind a big pillow on the bed; only its tail
 * pokes up over the pillow, swaying gently).
 * Mamas only: kicking-ball (winds up and kicks a ball hard with one foot; it flies up and off to the side and he
 * watches it go, pointing after it).
 * Mamas only: lying-on-right-side (lies awake on his right side in bed, the right hand under the cheek, the head on
 * the pillow and the legs slightly bent; he first lies flat on his tummy, then slowly rolls onto his right side).
 * Children: performing-salah (performs the prayer calmly, seen from the side on a prayer mat: standing with folded
 * hands, rukuk, i'tidal, sujud, sitting, sujud again, holding each posture).
 * Mamas only: praying-hastily (prays in a hurry, seen from the side: the same postures follow each other very quickly,
 * and now and then the head turns outside as if he remembers the playground).
 * Mamas and Mother: shaking-blanket (stands holding the top edge of a blanket with both hands and flaps it up and
 * down; after a strong flap the blanket floats softly up, then slowly falls; e.g. beside the bed).
 * Mamas only: shaking-pillow (holds a pillow by its top corners with both hands, lifts it slowly and gives it one
 * soft flap over the bed, a few fluffs floating off, then holds it still).
 * Mochi only: jumping-over-puddle (trots up to a small puddle on the ground, hops lightly over it, lands softly on
 * the far side, then looks back at the puddle while its tail wags gently; the puddle is drawn with it).
 * Mochi only: grooming-tail (sits, pulls its orange tail round to the front with a front paw and slowly licks it,
 * nonchalant, now and then glancing at Mamas as if nothing happened; e.g. pretending to be busy after a fright).
 * Mamas only: pointing-at-bee (leans forward a little, curious, and points at a small bee resting on a flower in front
 * of him; the bee takes off and slowly circles the flower while his finger follows it; the flower and bee are drawn with him).
 * Mamas only: pointing-at-sky (looks up happily, raises one hand high and points at the sky towards the crescent
 * moon, bobbing softly on tiptoe).
 * Friend only: swinging (sits on a swing seat holding both ropes and swings slowly back and forth, the legs
 * stretched out on the way forward and tucked under the seat on the way back; the swing is drawn with him).
 * Mamas only: stomping-arms-crossed (sulks with his back to a football goal: shoulders drooping, both arms folded
 * across the chest, he gently stamps one foot twice in annoyance, without shouting).
 * Mamas only: shaking-hands (holds out his hand to the friend, who takes it; both lean in a little, cheerfully,
 * and the clasped hands bob gently up and down twice).
 * Mamas only: pushing-swing (seen from the side: stands behind a swing Ali rides, holding the rope, and each time it
 * swings back pushes Ali's back with both hands, leaning in; Ali and the swing are drawn with him).
 * Mamas only: drawing-with-crayon (sits cross-legged on the grass with a sheet of paper in front of him, slowly
 * scribbling with a crayon, now and then lifting his head to look at what he is drawing, then drawing on).
 * Mamas only: gripping-swing-rope (stands beside a swing, holding its rope tightly with both hands and leaning in
 * towards it, stubborn, giving it slow soft tugs; the swing is drawn with him).
 * Mother only: holding-shoulders (kneels at Mamas's height, Mamas close at her right, and gently rests both hands
 * on his shoulders while speaking softly to him).
 * Mochi only: pushing-toy-car (pats a little blue toy car with a front paw until it rolls slowly under a sofa, then
 * creeps closer and peeks under the sofa, curious; the sofa and car are drawn with it).
 * Mochi only: sitting-on-swing (hops lightly onto the seat of a wooden swing and sits there relaxed, its tail
 * dangling and wagging, while the swing sways slowly; the swing is drawn with it).
 * Mamas only: tugging-swing-rope (the swing seen from the front: Mamas and Ali, drawn with him, each grip the rope on
 * their side with both hands and pull it towards themselves, leaning back; the seat is dragged and tips to and fro).
 * Mother and Mamas: covering-mouth-with-hand (shows how to yawn politely: slowly raises the right palm and rests it in
 * front of the mouth, the eyes half closing, lowers it again and nods gently; Mother does it seated).
 * Mochi only: chasing-leaf (makes small soft hops after a dry leaf drifting slowly in front of it, reaching up with a
 * front paw to try to pat it; the leaf is drawn with it).
 * Mochi only: drinking-from-bowl (walks slowly up to a small water bowl on the floor, bows its head down and laps the
 * water slowly, eyes shut in relief, its tail wagging gently; the bowl is drawn with it).
 * Mochi only: falling-into-puddle (a little frog hops up in front of Mochi; Mochi startles, leaps back in a funny arc
 * and lands softly in a shallow puddle with a small splash, then shakes its body dry while the frog hops away; the
 * frog and puddle are drawn with it).
 * Mamas only: lifting-water-dipper (stands cross, frowning with tense raised shoulders, then slowly lifts a dipper of
 * water with both hands and aims it at a row of ants on the ground, as if about to pour; the water never spills).
 * Mother only: lifting-plate-carefully (crouches behind a small mat, slowly lifts a plate of biscuits off it with both
 * hands, then stands up holding it and looks down at the row of ants still marching safely across the mat; the mat,
 * plate and ants are drawn with her).
 * Mochi only: chasing-leaf-over-fence (a dry leaf blows past and floats over a low wooden fence; Mochi runs after it,
 * hops lightly through an open gap in the fence and keeps running after the leaf until it is far away; the fence and
 * leaf are drawn with it).
 * Mochi only: sneezing-and-rolling (pounces down until its nose touches the ground, its head jerks back in a funny
 * "Hacih!" sneeze, then it rolls slowly over onto its side in the grass and gets back up, shaking its head).
 * Mamas only: yawning-wide (sits on the bed, slowly stretches both arms up and yawns wide with the mouth uncovered,
 * the head tipped back a little and the shoulders lifting, then lowers his hands onto his knees, drowsy; on the bed
 * in the bedrooms).
 * Mochi only: wandering-lost (soaking wet and lost, walks slowly and uncertainly while turning its head to the left
 * and then to the right, stops, trembles softly with drops dripping off its fur, then gives a small sad meow).
 * Mamas only: waving-goodbye (faces Ali, raises one hand high and waves it slowly left and right a few times,
 * cheerfully bobbing a little on tiptoe, saying goodbye before going home).
 * Mochi only: pawing-at-tv-screen (hops in front of a television, stands on its hind legs and pats the ball on the
 * screen with its front paw a few times, then sits back down and tilts its head, puzzled, because the ball can't be
 * caught; the TV and a "?" are drawn with it).
 * Mamas only: writing-schedule (sits cross-legged on the carpet beside Mother, drawing his daily schedule on a big
 * sheet of paper with crayons: a television, a ball, a broom and the Qur'an, each with a little scribbled word; after
 * each picture he turns to Mother and nods softly; the carpet, paper and crayon are drawn with him).
 * Mochi only: dashing-under-desk (jumps with fright, then dashes quickly but smoothly under a wooden study desk and
 * lies curled up beneath it, now and then leaning out to peek; the desk is drawn with it).
 * Mamas only: watching-tv-hugging-pillow (sits on a sofa hugging a pillow at his chest, absorbed in a switched-on TV
 * at his right, leaning in towards it and now and then wiggling a little with joy; the sofa and TV are drawn with him).
 * Mochi only: covering-head-with-paws (curled up at the foot of the bed with its tail wrapped round, slowly covers its
 * head with both front paws like an earthquake drill, now and then lifting one paw to peek out cutely; bedrooms).
 * Mamas only: peeking-into-box-sneakily (stands at a cake box on a little stool, glances carefully right and left as
 * if afraid of being caught, then slowly lifts its lid step by step and peeks in; the box and stool are drawn with him).
 * Mamas only: knocking-door (stands before a closed bedroom door at his right, raises his right hand and softly knocks
 * three times with the knuckles while bowing a little, then lowers the hand to his side and waits; the door is drawn
 * with him).
 * Mamas only: catching-falling-cake (a slice of cake pops out of an open cake box on a stool at his right, he quickly
 * holds out both hands and catches it before it falls, then lets out a long sigh of relief; box and cake drawn with him).
 * Mamas only: brushing-teeth (stands at a small sink holding a little toothbrush and slowly brushes the upper, lower,
 * front and back teeth while white foam builds at the mouth, now and then gargling from a small cup; sink drawn with him).
 * Mamas only: putting-toys-in-box (squats down, picks his toys up off the floor one by one, a toy car, a block and a
 * wooden elephant, and sets each neatly into a toy box at his right, then closes its lid and stands up smiling,
 * satisfied; the toys and box are drawn with him).
 * Mamas only: ducking-under-desk (crouches under a sturdy wooden study desk with his head ducked, one hand covering
 * his head and the other gripping a desk leg tightly; the desk and Mother kneeling and ducking beside it are drawn
 * with him).
 * Mamas only: climbing-slide-ladder (slowly climbs the tall ladder of a slide one rung at a time, both hands gripping
 * its rails tightly, now and then looking down at the ground before climbing on; the ladder and slide are drawn with him).
 * Mamas only: climbing-off-bed-carefully (slides slowly down off the edge of a low bed at his right onto the floor,
 * stooping a little and holding the corner of the blanket, glancing carefully left and right; the bed is drawn with him).
 * Mamas only: digging-pot-with-spoon (squats in front of a small flower pot at his right, raises a little spoon, aims
 * it at the soil and slowly lowers it until its tip just touches the surface, as if about to dig; pot drawn with him).
 * Mamas only: pointing-at-cat (sleeves rolled up for wudhu, he sees Mochi lapping water from a dipper on the floor at
 * his right, gives a small startled hop back, leaning back a little, and points at the cat; Mochi and dipper drawn with him).
 * Mamas only: stomping-pointing-at-cat (stands annoyed on a play carpet with toy blocks scattered around, shoulders
 * raised and one fist on the hip, pointing down at Mochi at his right while gently stamping one foot twice, without
 * shouting; the carpet and blocks are drawn with him).
 * Mochi only: sitting-in-basket-with-ribbon (a woven basket rises from behind a garden fence with nobody in sight and
 * glides down in front of it; Mochi, a red ribbon bow at its neck, sits upright inside with its chest puffed out like
 * a little king while its tail sways slowly; the fence, basket and ribbon are drawn with it).
 * Mochi only: chasing-toy-car-and-tumbling (trots after a little red toy car gliding over the grass, tries to pat it
 * with a front paw just as it rolls away, tumbles slowly onto its side, then gets back up shaking its head; the car is
 * drawn with it).
 * Mochi only: pushing-ball-to-friend (nudges a small ball slowly to the left with its head and front paw, three gentle
 * times, until it rolls away and stops at the feet of the friend sitting there, then tumbles comically onto its side
 * and sits up again; the ball is drawn with it).
 * Mochi only: chasing-own-ribbon (slowly turns round and round on a round carpet after the loose end of the red ribbon
 * bow at its neck, then stops dizzy, sways with little stars circling its head and sits down; carpet, ribbon and stars
 * are drawn with it).
 * Mochi only: jumping-into-laundry-basket (trots up to a laundry basket by the fence and hops lightly into it, then
 * curls up snugly among colourful socks so only its head, with the red ribbon bow, and its swaying tail poke out;
 * the basket and socks are drawn with it).
 * Mamas only: pointing-over-fence (stands beside a tall garden fence at his right, rises slowly onto tiptoe to peer
 * over it and anxiously points over its top at the house next door with small gentle jabs, the other hand worried on
 * the tummy; the fence and the neighbour's roof are drawn with him).
 * Mother only: checking-child-hands (kneels at Mamas's height, Mamas at her right, gently lifts both his hands and
 * slowly turns them palms up to look at his chocolate-smeared fingers).
 * Mochi only: sleeping-on-cold-compress (reaches up to the edge of the bed, takes the wet compress cloth in its mouth,
 * tugs it down onto the floor and curls up asleep on it; then startles at the cold, its fur puffing up, and gives a
 * small "Hatchi!" sneeze with its whiskers wiggling; the bed edge and cloth are drawn with it).
 * Mamas only: waving-shovel-at-waves (stands tall facing the sea, one fist on the hip, thrusts a small plastic shovel up
 * towards the waves and swings it to and fro as if shooing them away, while his knees tremble a little; e.g. ocean).
 * Mamas only: washing-hands (stands behind a small sink, wets his hands under the tap, rubs the palms and between
 * the fingers into a soapy lather, rinses it off, then lifts both clean hands proudly with a smile; sink drawn with him).
 * Mamas only: eating-rice-right-hand (sits cross-legged behind a low table with a plate of rice, scoops rice with a
 * spoon in his right hand, slowly brings it to his mouth and chews happily, again and again; the left hand rests still
 * on the table; the table, plate and spoon are drawn with him).
 * Friend only: holding-friends-arm (stands at Mamas's left and gently holds Mamas's arm, stretched back towards him,
 * with both hands, keeping him from walking off to the fence, leaning back a little and swaying, unsure).
 * Mamas only: jumping-on-bed (stands on the mattress, spreads both arms wide towards the starry window, bends the knees
 * softly three times while counting "1, 2, 3", then hops up a little and lands gently as the mattress bounces slowly;
 * the bed and the counted numbers are drawn with him).
 * Mamas only: petting-cat (squats down beside Mochi at his right, giggling softly, and slowly strokes its back with one
 * hand again and again while Mochi shuts its eyes, content; his cap is speckled with droplets from Mochi's sneeze;
 * Mochi is drawn with him).
 * Mochi only: shaking-sock-off-head (crawls out from under a blanket on a sofa with Mamas's blue sock over its head,
 * then shakes its head side to side a few times, funnily, trying to get it off, but the sock stays on, its floppy toe
 * swinging; the sofa, blanket and sock are drawn with it).
 * Mamas only: removing-sock-from-cat (squats in front of Mochi, whose head is stuck in a blue sock, and with both hands
 * slowly and gently draws the sock up until it comes off; Mochi shakes its head for a moment, then happily rubs its
 * body against his legs; Mochi and the sock are drawn with him).
 * Mochi only: stretching-and-rubbing-toe (crawls out from under the end of Mamas's blanket, stretches long and low with
 * a front paw reaching out and the tail swishing, gently rubs its head against Mamas's big toe poking out of the blanket,
 * then curls up asleep by his foot; the blanket and the foot are drawn with it).
 * Mother only: checking-forehead (kneels at Mamas's height, Mamas at her right, and slowly lays the back of her hand
 * on his forehead, keeping it there gently to feel whether he is warm).
 * Mamas only: sitting-on-slide-top (seen from the side: sits at the top of a tall slide, both hands gripping its side
 * rails, legs stretched straight out along the chute, taking slow deep breaths as he gets ready to slide; the slide is
 * drawn with him).
 * Mamas only: holding-paper-boat (sits on the bed holding a small paper boat that reads "Cepat sembuh, Mamas!" in both
 * hands, looks at it with a smile, then slowly sets it down beside the pillow; the boat and pillow are drawn with him).
 * Mamas only: thumbs-up-proud (stands up tall with the chest puffed out a little, proudly holds his right fist out in
 * front with the thumb up, the other hand on the hip, and nods slowly twice).
 * Mamas only: tugging-mothers-dress (stands at Mother's left and gently tugs the hem of her abaya with one hand again
 * and again, his body swaying softly side to side, whining, his eyes up at her; Mother is drawn standing with him).
 * Mamas only: pressing-hands-on-window (seen from outside through a rain-wet window: he slowly presses both palms
 * flat on the glass and gazes out towards Ali, the shoulders sinking with a quiet sigh, the head drooping a little
 * while raindrops trickle down the pane; the window is drawn with him).
 * Mamas only: tiptoeing-dizzy (creeps slowly on tiptoe towards a door at his right, then his steps falter, he sways
 * gently holding the side of his head with one hand, little stars circling over it, and slowly sinks down to sit on
 * the floor; the door is drawn with him).
 * Friend only: slipping-paper-under-door (holding an umbrella over his head, squats before a house's front door at his
 * right, slides a small folded paper into the gap under the door, then stands up and runs off home with little steps;
 * the door and the paper are drawn with him).
 * Mother only: giving-medicine-spoon (sits on the edge of a bed, Mamas at her right, slowly pours pink syrup from a
 * small bottle into a little spoon, then gently holds the spoon out in front of his mouth; the bed is drawn with her).
 * Mother only: stroking-child-head (sits on the edge of a bed where Mamas lies asleep, his head on the pillow at her
 * right, and slowly, again and again, strokes his head with her right hand, leaning towards him lovingly; the bed and
 * Mamas are drawn with her).
 * Mamas only: wiping-hands-with-napkin (sits on a dining chair and secretly rubs both hands with a napkin under the
 * table, glancing now and then towards Mother, but the brown soil stains on his fingers stay; the table is drawn with him).
 * Mamas only: wiping-hands-on-pants (stoops a little and rubs both muddy palms up and down on his trousers, the hands
 * taking turns, until brown smudges of soil are left on them; then straightens up, turns to the left and runs off
 * screen with little steps, going home).
 * Mamas only: hiding-hands-behind-back (stiffens and quickly tucks both hands behind his back, the shoulders lifting a
 * little and the head bowed, with an awkward little smile, as if caught out).
 * Mother only: washing-toothbrush (stands at a small sink, Mamas at her right, holds his blue toothbrush under the
 * running tap and slowly rubs the bristles clean with her fingers, then shakes it once and holds it out to him; the
 * sink is drawn with her).
 * Mochi only: yawning-and-sneezing-at-toothbrush (stretches long and low, yawns wide "Hoaaam", then walks up to a
 * toothbrush lying on Mamas's lap, sniffs it and gives a funny "Hatchi!" sneeze, the head jerking back and the whiskers
 * wiggling; Mamas's knee and the toothbrush are drawn with it).
 * Mamas only: hiding-toothbrush-under-pillow (standing behind a bed with a blue toothbrush, glances right and left,
 * lifts the near end of the pillow, quietly slips the toothbrush under it, then pats the pillow neat again; the bed,
 * pillow and toothbrush are drawn with him).
 * Mamas only: sliding-down-slide (sits at the top of a tall slide holding both side rails, slides slowly down leaning
 * back a little, then slips off its end onto the sand and sits there cheering with both arms up; the slide and sand
 * are drawn with him; e.g. playground).
 * Mochi only: sliding-and-tumbling-in-sand (slides down a playground slide with all four legs spread wide, shoots into
 * the sand pit at the bottom and tumbles over once funnily, its fur ruffled and sandy, then sits up shaking its head;
 * the slide and sand pit are drawn with it).
 * Mochi only: carrying-toothbrush-in-mouth (walks in proudly with its head held high, Mamas's blue toothbrush held
 * crosswise in its mouth, its tail raised upright and swaying slowly; the toothbrush is drawn with it).
 */
export const ACTIONS = [
  'holding',
  'reading-quran',
  'praying',
  'eating',
  'playing',
  'sleeping',
  'circling',
  'falling',
  'approaching',
  'licking',
  'wearing-backpack',
  'hugging-knees',
  'carrying-cat',
  'hugging',
  'opening-door',
  'craving',
  'hiding-under-blanket',
  'blocks-collapsing',
  'shouting',
  'startled',
  'scratching-head',
  'sleeping-in-bed',
  'falling-asleep',
  'rolling-in-bed',
  'stacking-blocks',
  'turning-on-flashlight',
  'hiding-under-sofa',
  'hiding-behind-sofa',
  'doing-wudhu',
  'drying-face-with-towel',
  'hiding-behind-pillow',
  'kicking-ball',
  'lying-on-right-side',
  'praying-hastily',
  'performing-salah',
  'shaking-blanket',
  'shaking-pillow',
  'jumping-over-puddle',
  'grooming-tail',
  'pointing-at-sky',
  'swinging',
  'pointing-at-bee',
  'drawing-with-crayon',
  'gripping-swing-rope',
  'holding-shoulders',
  'pushing-swing',
  'pushing-toy-car',
  'shaking-hands',
  'sitting-on-swing',
  'stomping-arms-crossed',
  'tugging-swing-rope',
  'covering-mouth-with-hand',
  'chasing-leaf',
  'drinking-from-bowl',
  'falling-into-puddle',
  'lifting-water-dipper',
  'lifting-plate-carefully',
  'chasing-leaf-over-fence',
  'sneezing-and-rolling',
  'yawning-wide',
  'wandering-lost',
  'waving-goodbye',
  'pawing-at-tv-screen',
  'dashing-under-desk',
  'watching-tv-hugging-pillow',
  'covering-head-with-paws',
  'peeking-into-box-sneakily',
  'knocking-door',
  'catching-falling-cake',
  'putting-toys-in-box',
  'writing-schedule',
  'ducking-under-desk',
  'brushing-teeth',
  'climbing-off-bed-carefully',
  'digging-pot-with-spoon',
  'stomping-pointing-at-cat',
  'sitting-in-basket-with-ribbon',
  'chasing-toy-car-and-tumbling',
  'pushing-ball-to-friend',
  'pointing-at-cat',
  'checking-child-hands',
  'waving-shovel-at-waves',
  'washing-hands',
  'eating-rice-right-hand',
  'chasing-own-ribbon',
  'jumping-into-laundry-basket',
  'holding-friends-arm',
  'jumping-on-bed',
  'pointing-over-fence',
  'petting-cat',
  'shaking-sock-off-head',
  'removing-sock-from-cat',
  'stretching-and-rubbing-toe',
  'checking-forehead',
  'slipping-paper-under-door',
  'giving-medicine-spoon',
  'sleeping-on-cold-compress',
  'tiptoeing-dizzy',
  'pressing-hands-on-window',
  'stroking-child-head',
  'tugging-mothers-dress',
  'holding-paper-boat',
  'thumbs-up-proud',
  'wiping-hands-with-napkin',
  'wiping-hands-on-pants',
  'hiding-hands-behind-back',
  'washing-toothbrush',
  'yawning-and-sneezing-at-toothbrush',
  'climbing-slide-ladder',
  'sitting-on-slide-top',
  'sliding-down-slide',
  'sliding-and-tumbling-in-sand',
  'hiding-toothbrush-under-pillow',
  'carrying-toothbrush-in-mouth',
] as const;

export const SCENE_TYPES = ['story', 'prayer', 'question'] as const;

export const AGE_GROUPS = ['1-3', '4-6', '7-10', '1-10'] as const;

/** Video format: standard (16:9, 5–8 minutes) or YouTube Shorts (9:16, < 60 seconds). */
export const FORMATS = ['standard', 'short'] as const;

export const FORMAT_LABEL = { standard: 'Video biasa', short: 'YouTube Shorts' } as const;

/** Choice when approving material: 'both' splits one idea into two episodes (standard video + Shorts). */
export const FORMAT_CHOICES = [...FORMATS, 'both'] as const;
export type FormatChoice = (typeof FORMAT_CHOICES)[number];
export const FORMAT_CHOICE_LABEL: Record<FormatChoice, string> = { ...FORMAT_LABEL, both: 'Keduanya (Video + Shorts)' };

/**
 * Extra gain for the opening music on top of the music volume setting: intro tracks are mixed quieter than
 * the narration (about 6 dB here). +30%, then another +25% at the owner's request (1.3 × 1.25); the current
 * track still peaks at about 0.64, well below clipping. Rendering may go above 1.
 */
export const INTRO_MUSIC_GAIN = 1.625;

/** Size & intro/outro duration per format. */

export const FORMAT_SPEC = {
  // the opening stays short (at most 5 s, longer intro music fades out) so children reach the story quickly
  // the closing is long enough for a YouTube end screen (5–20 s), so the owner can point to the next video
  standard: { width: 1920, height: 1080, introSeconds: 3, outroSeconds: 8, maxIntroSeconds: 5, maxOutroSeconds: 12 },
  // a Short has no opening card: viewers decide in the first 3 s whether to swipe, so it opens on the hook itself
  short: { width: 1080, height: 1920, introSeconds: 0, outroSeconds: 2, maxIntroSeconds: 0, maxOutroSeconds: 4 },
} as const;

/** Voice pitch shift limit (semitones). Beyond this voice starts sounding unnatural. */
export const MAX_PITCH = 4;

/**
 * Speech tempo range for voice effects. This is children's education: speech may be slowed down to be
 * easier to follow, but never sped up beyond how it was spoken.
 */
export const SPEAKING_TEMPO_LIMITS = { min: 0.7, max: 1 } as const;

/** Tempo clamped to SPEAKING_TEMPO_LIMITS. */
export function clampSpeakingTempo(tempo: number): number {
  return Math.max(SPEAKING_TEMPO_LIMITS.min, Math.min(SPEAKING_TEMPO_LIMITS.max, tempo));
}

/**
 * FFmpeg voice transformation filter. `pitch` (semitones) shifts pitch and timbre
 * (+ sounds younger/childlike, − heavier); `tempo` 1 = original speech speed (never faster, see above).
 */
export function voiceFilter({ pitch = 0, tempo = 1 }: { pitch?: number; tempo?: number }): string | undefined {
  const st = Math.round(pitch * 2) / 2;
  const tp = clampSpeakingTempo(tempo);
  if (!st && Math.abs(tp - 1) < 0.005) return undefined;
  const f = 2 ** (st / 12);
  return `aresample=48000,asetrate=${(48000 * f).toFixed(0)},aresample=48000,atempo=${(tp / f).toFixed(5)}`;
}

/** Shift pitch of entire episode recording without changing tempo (0 = no filter). */
export function pitchFilter(semitones: number): string | undefined {
  return voiceFilter({ pitch: Math.max(-MAX_PITCH, Math.min(MAX_PITCH, semitones)) });
}

/** Voice per speaker in per-scene recording. Can be changed in Settings page. */
export const SPEAKERS = ['narrator', 'mother', 'mamas', 'mochi', 'friend', 'man', 'woman', 'teacher'] as const;
export const DEFAULT_CHARACTER_VOICE: Record<(typeof SPEAKERS)[number], { pitch: number; tempo: number; note: string }> = {
  narrator: { pitch: 0, tempo: 1, note: 'suara asli' },
  // Small pitch shifts only: too much shift sounds like robot/chipmunk
  mother: { pitch: -1.5, tempo: 0.96, note: 'sedikit lebih berat, kalem & pelan' },
  mamas: { pitch: 2.5, tempo: 1, note: 'lebih muda & ceria, tetap natural' },
  mochi: { pitch: 4, tempo: 1, note: 'kecil & menggemaskan' },
  friend: { pitch: 3.5, tempo: 1, note: 'anak-anak, sedikit beda dari Mamas' },
  man: { pitch: -2.5, tempo: 0.96, note: 'bapak-bapak, berat & ramah' },
  woman: { pitch: -0.5, tempo: 0.98, note: 'ibu-ibu, ramah' },
  teacher: { pitch: 0, tempo: 0.96, note: 'guru, jelas & sabar' },
};
export const CHARACTER_PITCH_LIMITS = { min: -6, max: 9 };
/** Memorization video recitation voice: higher like children & slower for easy following. */
export const DEFAULT_MEMORIZATION_VOICE = { pitch: 3, tempo: 0.85, note: 'seperti anak-anak, lebih pelan' };

export const MUSIC_TYPES = ['intro', 'outro'] as const;
export type MusicType = (typeof MUSIC_TYPES)[number];

export const STATUS_LABEL = {
  idea: 'Ide',
  writing: 'Penulis sedang menulis…',
  reviewing: 'Reviewer sedang memeriksa…',
  needs_script_approval: 'Menunggu persetujuan naskah',
  directing: 'Sutradara & Channel Manager bekerja…',
  needs_audio: 'Menunggu rekaman suara',
  rendering: 'Video sedang dirender…',
  needs_video_approval: 'Menunggu persetujuan video',
  uploading: 'Sedang diupload…',
  scheduled: 'Terjadwal tayang',
  published: 'Tayang',
  rejected: 'Ditolak',
  error: 'Error',
} as const;

export type EpisodeStatus = keyof typeof STATUS_LABEL;

/** Statuses when an agent is working (dashboard will auto-refresh). */
export const BUSY_STATUSES: EpisodeStatus[] = [
  'writing',
  'reviewing',
  'directing',
  'rendering',
  'uploading',
];

/** Dashboard board columns. */
export const PHASES: { title: string; statuses: EpisodeStatus[] }[] = [
  { title: 'Ide', statuses: ['idea'] },
  { title: 'Naskah', statuses: ['writing', 'reviewing', 'needs_script_approval'] },
  { title: 'Rekam Suara', statuses: ['directing', 'needs_audio'] },
  { title: 'Video', statuses: ['rendering', 'needs_video_approval', 'uploading'] },
  { title: 'Tayang', statuses: ['scheduled', 'published'] },
  { title: 'Arsip', statuses: ['rejected', 'error'] },
];

/** Statuses waiting for the channel owner's action. */
export const WAITING_STATUSES: EpisodeStatus[] = ['needs_script_approval', 'needs_audio', 'needs_video_approval', 'error'];

/** Statuses that can't be moved to Draft (already on YouTube or being uploaded). */
export const NO_DRAFT_STATUSES: EpisodeStatus[] = ['uploading', 'scheduled', 'published'];

export const FPS = 30;

/** Indonesian display labels for code-level enum values (the UI stays Indonesian). */
export const SPEAKER_LABEL: Record<(typeof SPEAKERS)[number], string> = {
  narrator: 'Narator',
  mother: 'Ibu',
  mamas: 'Mamas',
  mochi: 'Mochi',
  friend: 'Ali',
  man: 'Pak Hasan',
  woman: 'Bu Aminah',
  teacher: 'Bu Guru',
};
export const SCENE_TYPE_LABEL: Record<(typeof SCENE_TYPES)[number], string> = { story: 'cerita', prayer: 'doa', question: 'pertanyaan' };
export const EXPRESSION_LABEL: Record<(typeof EXPRESSIONS)[number], string> = {
  happy: 'senang',
  sad: 'sedih',
  thinking: 'berpikir',
  surprised: 'kaget',
  calm: 'tenang',
  crying: 'menangis',
};
export const BACKGROUND_LABEL: Record<(typeof BACKGROUNDS)[number], string> = {
  'bedroom-night': 'kamar malam',
  'bedroom-storm': 'kamar malam saat hujan petir',
  'house-front': 'depan pintu rumah (teras)',
  'night-storm': 'malam hujan petir (luar rumah)',
  'living-room': 'ruang tamu',
  garden: 'taman',
  'bee-garden': 'taman dengan pohon sarang lebah',
  honeycomb: 'sarang lebah & madu (dekat)',
  mosque: 'masjid',
  kitchen: 'dapur',
  'night-sky': 'langit malam',
  desert: 'gurun',
  ocean: 'laut',
  mountain: 'gunung',
  dawn: 'fajar',
  school: 'sekolah',
  'school-gate': 'gerbang sekolah',
  'school-yard': 'halaman sekolah',
  'rainy-window': 'dekat jendela saat hujan deras',
  'school-canteen': 'kantin sekolah',
  yard: 'halaman rumah',
  'yard-evening': 'halaman rumah senja',
  library: 'perpustakaan',
  ablution: 'tempat wudhu',
  'inside-mosque': 'dalam masjid',
  playground: 'taman bermain',
  market: 'pasar',
  store: 'toko',
};

/** Default name & personality per speaker (owner can change them in Settings → Karakter). */
export const DEFAULT_CHARACTER_PROFILES: Record<(typeof SPEAKERS)[number], { name: string; description: string }> = {
  mamas: {
    name: 'Mamas',
    description:
      'Anak laki-laki, 4 tahun. Peci rajut biru, baju koko putih berkerah abu-abu. Ceria, polos, penasaran, suka bertanya "kenapa?". Ibu memanggilnya "Mas" / "Mamas".',
  },
  mother: {
    name: 'Ibu',
    description:
      'Ibunda Mamas. Kerudung pink panjang, abaya navy. Lembut, sabar, menjelaskan dengan bahasa sederhana dan contoh sehari-hari. Mamas memanggilnya "Ibu".',
  },
  mochi: { name: 'Mochi', description: 'Kucing oranye milik keluarga. Tidak bicara, hanya bereaksi lucu.' },
  friend: {
    name: 'Ali',
    description:
      'Teman sebaya Mamas di sekolah dan tetangga, anak laki-laki 5 tahun. Rambut hitam pendek, kaos hijau bergaris, celana biru. Ramah, aktif, suka bermain bola; kadang berbeda pendapat dengan Mamas, lalu mereka belajar saling mengalah.',
  },
  man: {
    name: 'Pak Hasan',
    description:
      'Bapak dewasa untuk peran tambahan: tetangga, pedagang buah/sayur, penjual di warung, satpam sekolah, atau ayah teman. Peci hitam, kemeja batik cokelat, celana abu-abu, janggut tipis. Ramah dan suka menyapa anak-anak. Anak-anak memanggilnya "Pak".',
  },
  woman: {
    name: 'Bu Aminah',
    description:
      'Ibu dewasa untuk peran tambahan: tetangga, pedagang kue/sayur, penjual di pasar, atau ibu teman. Kerudung toska, tunik krem, rok cokelat. Hangat dan suka memuji anak yang sopan. Anak-anak memanggilnya "Bu".',
  },
  teacher: {
    name: 'Bu Guru',
    description:
      'Guru Mamas dan Ali di sekolah atau TPA. Kerudung biru muda, seragam guru khaki, berkacamata, sering memeluk buku. Sabar, jelas, dan suka bertanya kepada murid. Murid memanggilnya "Bu Guru".',
  },
  narrator: { name: 'Narator', description: 'Suara hangat yang bercerita sebelum tidur.' },
};

/** Default base colors of the drawn characters (matching the original artwork). */
export const DEFAULT_CHARACTER_LOOKS = {
  mamas: { skin: '#F6CBAE', cap: '#3E6E9E', shirt: '#F8F7F2', pants: '#4B5468' },
  mother: { skin: '#F7CFB4', hijab: '#F3A9C2', dress: '#24305E' },
  mochi: { fur: '#F0A04B', belly: '#FCE3C4' },
  friend: { skin: '#E3AD87', hair: '#2A1E1A', shirt: '#3FA27A', pants: '#3E5A8C' },
  man: { skin: '#D9A07C', cap: '#2B2B30', shirt: '#9A5B34', pants: '#5E6470' },
  woman: { skin: '#F2C4A2', hijab: '#3FA7A0', shirt: '#EFE3C8', skirt: '#7A5440' },
  teacher: { skin: '#F4C9AC', hijab: '#8EC3E6', shirt: '#B8A47A', skirt: '#4A3C33' },
} as const;

/** Indonesian labels of the editable color parts, for the Settings form. */
export const CHARACTER_LOOK_LABEL: Record<string, string> = {
  skin: 'Kulit',
  cap: 'Peci',
  shirt: 'Baju',
  pants: 'Celana',
  hijab: 'Kerudung',
  dress: 'Abaya / gamis',
  skirt: 'Rok',
  fur: 'Bulu',
  hair: 'Rambut',
  belly: 'Perut',
};

/** Prompt files the owner may edit in Settings (file name in packages/agents/prompts → label). */
export const EDITABLE_PROMPTS = {
  'pedoman-channel': '📜 Pedoman channel (dibaca semua pegawai)',
  riset: '🔎 Miku · Content Research',
  penulis: '✍️ Chimi · Penulis naskah',
  reviewer: '🛡️ Choki · Kids & Syariah Reviewer',
  sutradara: '🎬 Momo · Sutradara',
  ilustrator: '🖼️ Ilustrator hafalan',
  'channel-manager': '📈 Lulu · Channel Manager',
  manajer: '🧭 Mochi · Manajer',
} as const;

/**
 * Free AI voice (Gemini TTS through a Google AI Studio key without billing): prebuilt voice and speaking
 * style per speaker. The style is spoken as an instruction, not read aloud.
 */
/**
 * Free AI voice per speaker (Gemini TTS prebuilt voice + speaking style). Gemini has no child voices, so a
 * child is a cheerful male voice with `pitch` (semitones) raised; the shift is baked into the generated file.
 */
/** Pace every AI voice keeps: the audience are young children who must follow every word. */
/** Longest scene voice tone (a short mood, not a second script). */
export const MAX_VOICE_TONE_CHARS = 80;

/** Ready-made AI voice tones the owner can pick for a scene (any other short mood can be typed too). */
export const VOICE_TONE_OPTIONS = [
  'bercerita seram dan misterius',
  'ketakutan dan sedikit gemetar',
  'kaget',
  'sedih dan pelan',
  'menangis tersedu',
  'gembira dan bersemangat',
  'penasaran',
  'lega',
  'menyesal',
  'berbisik pelan',
  'tegas tapi tetap lembut',
  'menenangkan dan penuh kasih',
  'lucu dan jenaka',
] as const;

const CHILD_PACE = 'dengan tempo pelan dan jelas yang mudah dipahami anak kecil, tidak terburu-buru, dan beri jeda di setiap koma dan titik';

/** How a voice sounds on one model: the Gemini voice and the pitch shift (semitones) applied after it. */
export interface AiVoiceSound {
  voice: string;
  pitch?: number;
}

/**
 * AI voice per speaker. `fallback` is the sound on the older model, when the newest one does not suit it there
 * (Mamas's raised man's voice breaks up on the older model, so it uses a young voice instead).
 */
export const AI_VOICES: Record<(typeof SPEAKERS)[number], AiVoiceSound & { style: string; fallback?: AiVoiceSound }> = {
  narrator: {
    voice: 'Vindemiatrix',
    style: `Bacakan dengan hangat, tenang, dan pelan seperti mendongeng sebelum tidur untuk anak-anak, ${CHILD_PACE}`,
    // Vindemiatrix sounds unnatural on the older model, so the narrator there gets a softer, more human voice
    fallback: { voice: 'Achernar' },
  },
  mother: { voice: 'Sulafat', style: `Ucapkan dengan lembut, sabar, dan penuh kasih seperti seorang ibu berbicara kepada anaknya, ${CHILD_PACE}` },
  mamas: {
    voice: 'Achird',
    style: `Ucapkan dengan ceria dan polos seperti anak laki-laki berumur empat tahun, ${CHILD_PACE}`,
    pitch: 4,
    fallback: { voice: 'Leda', pitch: 1.5 },
  },
  mochi: { voice: 'Puck', style: `Ucapkan dengan lucu dan riang, ${CHILD_PACE}` },
  friend: { voice: 'Sadachbia', style: `Ucapkan dengan riang seperti anak laki-laki berumur lima tahun, ${CHILD_PACE}`, pitch: 2 },
  man: { voice: 'Umbriel', style: `Ucapkan dengan ramah dan hangat seperti bapak-bapak tetangga yang menyapa anak kecil, ${CHILD_PACE}` },
  woman: { voice: 'Aoede', style: `Ucapkan dengan ramah dan hangat seperti ibu-ibu tetangga yang berbicara kepada anak kecil, ${CHILD_PACE}` },
  teacher: { voice: 'Erinome', style: `Ucapkan dengan sabar, jelas, dan ceria seperti ibu guru TK yang mengajak muridnya belajar, ${CHILD_PACE}` },
};
