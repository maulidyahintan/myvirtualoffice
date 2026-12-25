import { describe, expect, it } from 'vitest';
import { ACTIONS, DEFAULT_CHARACTER_LOOKS } from './constants.ts';
import type { AppConfig } from './types.ts';
import { nextPartToRecord } from './studioOrder.ts';
import { CHILD_ONLY_ACTIONS, MOCHI_ONLY_ACTIONS, canPerform, characterLooks, faceStyleOf, mixesArabicAndIndonesian, hadithRecitedFeedback, maxVolumeDb, needsHumanVoice, opensWithGreeting, scenesReadingHadith } from './channel.ts';
import type { Evidence } from './types.ts';

describe('canPerform', () => {
  it('lets the extra grown-ups do only the simple actions they are drawn for', () => {
    for (const character of ['man', 'woman', 'teacher'] as const) {
      for (const action of ['approaching', 'holding', 'startled', 'waving-goodbye', 'reading-quran', 'praying'] as const) {
        expect(canPerform(character, action)).toBe(true);
      }
      for (const action of ['hugging', 'eating', 'kicking-ball', 'doing-wudhu', 'sleeping', 'hugging-knees'] as const) {
        expect(canPerform(character, action)).toBe(false);
      }
    }
  });

  it('lets Mochi do its own actions and play', () => {
    for (const action of [...MOCHI_ONLY_ACTIONS, 'playing'] as const) expect(canPerform('mochi', action)).toBe(true);
  });

  it('keeps the cat-only actions away from Mamas and Mother', () => {
    for (const character of ['mamas', 'mother'] as const) {
      for (const action of MOCHI_ONLY_ACTIONS) expect(canPerform(character, action)).toBe(false);
    }
  });

  it('does not let Mochi hold, read, pray or eat', () => {
    for (const action of ['holding', 'reading-quran', 'praying', 'eating'] as const) expect(canPerform('mochi', action)).toBe(false);
  });

  it('lets Mamas and Mother do every action that is not cat-only', () => {
    const humanActions = ACTIONS.filter((action) => !MOCHI_ONLY_ACTIONS.includes(action) && !CHILD_ONLY_ACTIONS.includes(action) && action !== 'hugging' && action !== 'scratching-head' && action !== 'sleeping-in-bed' && action !== 'stacking-blocks' && action !== 'turning-on-flashlight' && action !== 'doing-wudhu' && action !== 'drying-face-with-towel' && action !== 'falling-asleep' && action !== 'kicking-ball' && action !== 'lying-on-right-side' && action !== 'praying-hastily' && action !== 'rolling-in-bed' && action !== 'shaking-pillow' && action !== 'pointing-at-sky' && action !== 'swinging' && action !== 'pointing-at-bee' && action !== 'drawing-with-crayon' && action !== 'gripping-swing-rope' && action !== 'holding-shoulders' && action !== 'pushing-swing' && action !== 'shaking-hands' && action !== 'stomping-arms-crossed' && action !== 'tugging-swing-rope' && action !== 'lifting-water-dipper' && action !== 'lifting-plate-carefully' && action !== 'yawning-wide' && action !== 'waving-goodbye' && action !== 'watching-tv-hugging-pillow' && action !== 'knocking-door' && action !== 'catching-falling-cake' && action !== 'putting-toys-in-box' && action !== 'digging-pot-with-spoon' && action !== 'writing-schedule' && action !== 'peeking-into-box-sneakily' && action !== 'ducking-under-desk' && action !== 'brushing-teeth' && action !== 'climbing-off-bed-carefully' && action !== 'pointing-at-cat' && action !== 'stomping-pointing-at-cat' && action !== 'checking-child-hands' && action !== 'checking-forehead' && action !== 'waving-shovel-at-waves' && action !== 'washing-hands' && action !== 'eating-rice-right-hand' && action !== 'holding-friends-arm' && action !== 'pointing-over-fence' && action !== 'petting-cat' && action !== 'jumping-on-bed' && action !== 'removing-sock-from-cat' && action !== 'slipping-paper-under-door' && action !== 'giving-medicine-spoon' && action !== 'washing-toothbrush' && action !== 'tiptoeing-dizzy' && action !== 'pressing-hands-on-window' && action !== 'stroking-child-head' && action !== 'tugging-mothers-dress' && action !== 'holding-paper-boat' && action !== 'climbing-slide-ladder' && action !== 'sitting-on-slide-top' && action !== 'sliding-down-slide' && action !== 'hiding-toothbrush-under-pillow' && action !== 'hiding-hands-behind-back' && action !== 'wiping-hands-on-pants' && action !== 'wiping-hands-with-napkin' && action !== 'thumbs-up-proud');
    for (const action of humanActions) {
      expect(canPerform('mamas', action)).toBe(true);
      expect(canPerform('mother', action)).toBe(true);
    }
  });

  it('lets only Mother hug, and only the children hug their knees or carry the cat', () => {
    expect(canPerform('mother', 'hugging')).toBe(true);
    expect(canPerform('mamas', 'hugging')).toBe(false);
    expect(canPerform('friend', 'hugging-knees')).toBe(true);
    expect(canPerform('mother', 'carrying-cat')).toBe(false);
    expect(canPerform('mochi', 'licking')).toBe(true);
  });

  it('lets everyone walk up to someone', () => {
    for (const character of ['mamas', 'mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'approaching')).toBe(true);
  });

  it('lets only the children crave a treat', () => {
    expect(canPerform('mamas', 'craving')).toBe(true);
    expect(canPerform('friend', 'craving')).toBe(true);
    expect(canPerform('mother', 'craving')).toBe(false);
    expect(canPerform('mochi', 'craving')).toBe(false);
  });

  it('lets only Mamas tug the swing rope (Ali is drawn with him)', () => {
    expect(canPerform('mamas', 'tugging-swing-rope')).toBe(true);
    expect(canPerform('friend', 'tugging-swing-rope')).toBe(false);
    expect(canPerform('mother', 'tugging-swing-rope')).toBe(false);
    expect(canPerform('mochi', 'tugging-swing-rope')).toBe(false);
  });

  it('lets only Mamas tug Mother’s dress (Mother is drawn with him)', () => {
    expect(canPerform('mamas', 'tugging-mothers-dress')).toBe(true);
    expect(canPerform('friend', 'tugging-mothers-dress')).toBe(false);
    expect(canPerform('mother', 'tugging-mothers-dress')).toBe(false);
    expect(canPerform('mochi', 'tugging-mothers-dress')).toBe(false);
  });

  it('lets only the children hide under the blanket', () => {
    expect(canPerform('mamas', 'hiding-under-blanket')).toBe(true);
    expect(canPerform('friend', 'hiding-under-blanket')).toBe(true);
    expect(canPerform('mother', 'hiding-under-blanket')).toBe(false);
    expect(canPerform('mochi', 'hiding-under-blanket')).toBe(false);
  });

  it("lets only Mother dry a child's face with a towel", () => {
    expect(canPerform('mother', 'drying-face-with-towel')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi'] as const) expect(canPerform(character, 'drying-face-with-towel')).toBe(false);
  });

  it("lets only Mother hold a child's shoulders", () => {
    expect(canPerform('mother', 'holding-shoulders')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi'] as const) expect(canPerform(character, 'holding-shoulders')).toBe(false);
  });

  it("lets only Mother check a child's hands", () => {
    expect(canPerform('mother', 'checking-child-hands')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi'] as const) expect(canPerform(character, 'checking-child-hands')).toBe(false);
  });

  it("lets only Mother feel a child's forehead for a fever", () => {
    expect(canPerform('mother', 'checking-forehead')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi', 'man', 'woman', 'teacher'] as const) expect(canPerform(character, 'checking-forehead')).toBe(false);
  });

  it('lets only Mother give a child medicine with a spoon', () => {
    expect(canPerform('mother', 'giving-medicine-spoon')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi', 'teacher'] as const) expect(canPerform(character, 'giving-medicine-spoon')).toBe(false);
  });

  it("lets only Mother wash Mamas's toothbrush at the sink", () => {
    expect(canPerform('mother', 'washing-toothbrush')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi', 'woman'] as const) expect(canPerform(character, 'washing-toothbrush')).toBe(false);
  });

  it('lets only Mother lift the plate of biscuits carefully off the mat', () => {
    expect(canPerform('mother', 'lifting-plate-carefully')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi'] as const) expect(canPerform(character, 'lifting-plate-carefully')).toBe(false);
  });

  it("lets only Mother stroke the sleeping child's head", () => {
    expect(canPerform('mother', 'stroking-child-head')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi'] as const) expect(canPerform(character, 'stroking-child-head')).toBe(false);
  });

  it('lets only Mamas wipe his muddy hands on his trousers and run home', () => {
    expect(canPerform('mamas', 'wiping-hands-on-pants')).toBe(true);
    for (const character of ['mother', 'friend', 'mochi', 'man'] as const) expect(canPerform(character, 'wiping-hands-on-pants')).toBe(false);
  });

  it('lets only Mother and Mamas cover the mouth with a hand while yawning', () => {
    expect(canPerform('mother', 'covering-mouth-with-hand')).toBe(true);
    expect(canPerform('mamas', 'covering-mouth-with-hand')).toBe(true);
    for (const character of ['friend', 'mochi'] as const) expect(canPerform(character, 'covering-mouth-with-hand')).toBe(false);
  });

  it('lets only Mamas and Mother shake out a blanket', () => {
    expect(canPerform('mamas', 'shaking-blanket')).toBe(true);
    expect(canPerform('mother', 'shaking-blanket')).toBe(true);
    for (const character of ['friend', 'mochi'] as const) expect(canPerform(character, 'shaking-blanket')).toBe(false);
  });

  it('lets only Mochi hide under the sofa', () => {
    expect(canPerform('mochi', 'hiding-under-sofa')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'hiding-under-sofa')).toBe(false);
  });

  it('lets only Mamas shake a pillow', () => {
    expect(canPerform('mamas', 'shaking-pillow')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'shaking-pillow')).toBe(false);
  });

  it('lets only Mamas scratch his cap', () => {
    expect(canPerform('mamas', 'scratching-head')).toBe(true);
    expect(canPerform('friend', 'scratching-head')).toBe(false);
    expect(canPerform('mother', 'scratching-head')).toBe(false);
    expect(canPerform('mochi', 'scratching-head')).toBe(false);
  });

  it('lets only Mamas sleep tucked in bed', () => {
    expect(canPerform('mamas', 'sleeping-in-bed')).toBe(true);
    expect(canPerform('friend', 'sleeping-in-bed')).toBe(false);
    expect(canPerform('mother', 'sleeping-in-bed')).toBe(false);
    expect(canPerform('mochi', 'sleeping-in-bed')).toBe(false);
  });

  it('lets only Mamas fall asleep in bed', () => {
    expect(canPerform('mamas', 'falling-asleep')).toBe(true);
    expect(canPerform('friend', 'falling-asleep')).toBe(false);
    expect(canPerform('mother', 'falling-asleep')).toBe(false);
    expect(canPerform('mochi', 'falling-asleep')).toBe(false);
  });

  it('lets only Mamas lie on his right side in bed', () => {
    expect(canPerform('mamas', 'lying-on-right-side')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'lying-on-right-side')).toBe(false);
  });

  it('lets only Mamas roll restlessly in bed', () => {
    expect(canPerform('mamas', 'rolling-in-bed')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'rolling-in-bed')).toBe(false);
  });

  it('gives the collapsing block tower to the children only', () => {
    expect(canPerform('mamas', 'blocks-collapsing')).toBe(true);
    expect(canPerform('friend', 'blocks-collapsing')).toBe(true);
    expect(canPerform('mother', 'blocks-collapsing')).toBe(false);
    expect(canPerform('mochi', 'blocks-collapsing')).toBe(false);
  });

  it('lets only Mamas stack blocks', () => {
    expect(canPerform('mamas', 'stacking-blocks')).toBe(true);
    expect(canPerform('friend', 'stacking-blocks')).toBe(false);
    expect(canPerform('mother', 'stacking-blocks')).toBe(false);
    expect(canPerform('mochi', 'stacking-blocks')).toBe(false);
  });

  it('lets only Mamas pray in a hurry', () => {
    expect(canPerform('mamas', 'praying-hastily')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'praying-hastily')).toBe(false);
  });

  it('lets both children perform the prayer, but not Mother or Mochi', () => {
    for (const character of ['mamas', 'friend'] as const) expect(canPerform(character, 'performing-salah')).toBe(true);
    for (const character of ['mother', 'mochi'] as const) expect(canPerform(character, 'performing-salah')).toBe(false);
  });

  it('lets only Mamas brush his teeth at the sink', () => {
    expect(canPerform('mamas', 'brushing-teeth')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'brushing-teeth')).toBe(false);
  });

  it('lets only Mamas wash his hands at the sink', () => {
    expect(canPerform('mamas', 'washing-hands')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'washing-hands')).toBe(false);
  });

  it('lets only Mamas do wudhu at the tap', () => {
    expect(canPerform('mamas', 'doing-wudhu')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'doing-wudhu')).toBe(false);
  });

  it('lets only Mamas draw with a crayon', () => {
    expect(canPerform('mamas', 'drawing-with-crayon')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'drawing-with-crayon')).toBe(false);
  });

  it('lets only Mamas draw his schedule with crayons', () => {
    expect(canPerform('mamas', 'writing-schedule')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'writing-schedule')).toBe(false);
  });

  it('lets only Mamas kick the ball', () => {
    expect(canPerform('mamas', 'kicking-ball')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'kicking-ball')).toBe(false);
  });

  it('lets only Mamas point at the bee', () => {
    expect(canPerform('mamas', 'pointing-at-bee')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'pointing-at-bee')).toBe(false);
  });

  it('lets only Mamas point at the sky', () => {
    expect(canPerform('mamas', 'pointing-at-sky')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'pointing-at-sky')).toBe(false);
  });

  it('lets only Mamas point anxiously over the fence', () => {
    expect(canPerform('mamas', 'pointing-over-fence')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'pointing-over-fence')).toBe(false);
  });

  it('lets only Mamas give a proud thumbs up', () => {
    expect(canPerform('mamas', 'thumbs-up-proud')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'thumbs-up-proud')).toBe(false);
  });

  it('lets only Mamas wave goodbye', () => {
    expect(canPerform('mamas', 'waving-goodbye')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'waving-goodbye')).toBe(false);
  });

  it('lets only Mamas knock on the door', () => {
    expect(canPerform('mamas', 'knocking-door')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'knocking-door')).toBe(false);
  });

  it('lets only Mamas catch the falling cake', () => {
    expect(canPerform('mamas', 'catching-falling-cake')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'catching-falling-cake')).toBe(false);
  });

  it('lets only Mamas put his toys away in the toy box', () => {
    expect(canPerform('mamas', 'putting-toys-in-box')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'putting-toys-in-box')).toBe(false);
  });

  it('lets only Mamas squat at the pot and aim a spoon at its soil', () => {
    expect(canPerform('mamas', 'digging-pot-with-spoon')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'digging-pot-with-spoon')).toBe(false);
  });

  it('lets only Mamas eat rice from his plate with a spoon in the right hand', () => {
    expect(canPerform('mamas', 'eating-rice-right-hand')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'eating-rice-right-hand')).toBe(false);
  });

  it('lets only Mamas point in surprise at Mochi lapping from the dipper', () => {
    expect(canPerform('mamas', 'pointing-at-cat')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'pointing-at-cat')).toBe(false);
  });

  it('lets only Mamas squat and pet Mochi, which is drawn with him', () => {
    expect(canPerform('mamas', 'petting-cat')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'petting-cat')).toBe(false);
  });

  it('lets only Mamas take the sock off Mochi, which is drawn with him', () => {
    expect(canPerform('mamas', 'removing-sock-from-cat')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'removing-sock-from-cat')).toBe(false);
  });

  it('lets only Mamas hold the get-well paper boat, which is drawn with him', () => {
    expect(canPerform('mamas', 'holding-paper-boat')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'holding-paper-boat')).toBe(false);
  });

  it('lets only Mamas wipe his hands with a napkin at the dining table, which is drawn with him', () => {
    expect(canPerform('mamas', 'wiping-hands-with-napkin')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'wiping-hands-with-napkin')).toBe(false);
  });

  it('lets only Mamas hide his hands behind his back', () => {
    expect(canPerform('mamas', 'hiding-hands-behind-back')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'hiding-hands-behind-back')).toBe(false);
  });

  it('lets only Mamas hide the toothbrush under the pillow, which is drawn with him', () => {
    expect(canPerform('mamas', 'hiding-toothbrush-under-pillow')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi', 'man', 'woman', 'teacher'] as const) {
      expect(canPerform(character, 'hiding-toothbrush-under-pillow')).toBe(false);
    }
  });

  it('lets only Mamas sit at the top of the slide, which is drawn with him', () => {
    expect(canPerform('mamas', 'sitting-on-slide-top')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'sitting-on-slide-top')).toBe(false);
  });

  it('lets only Mamas press his palms on the rain-wet window, which is drawn with him', () => {
    expect(canPerform('mamas', 'pressing-hands-on-window')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'pressing-hands-on-window')).toBe(false);
  });

  it('lets only Mamas tiptoe to the door, get dizzy and sink to the floor', () => {
    expect(canPerform('mamas', 'tiptoeing-dizzy')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'tiptoeing-dizzy')).toBe(false);
  });

  it('lets only Mamas wave a toy shovel at the waves', () => {
    expect(canPerform('mamas', 'waving-shovel-at-waves')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'waving-shovel-at-waves')).toBe(false);
  });

  it('lets only Mamas duck under the desk, with Mother drawn beside him', () => {
    expect(canPerform('mamas', 'ducking-under-desk')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'ducking-under-desk')).toBe(false);
  });

  it('lets only the friend swing on the swing', () => {
    expect(canPerform('friend', 'swinging')).toBe(true);
    for (const character of ['mamas', 'mother', 'mochi'] as const) expect(canPerform(character, 'swinging')).toBe(false);
  });

  it('lets only Mamas stomp with his arms crossed', () => {
    expect(canPerform('mamas', 'stomping-arms-crossed')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'stomping-arms-crossed')).toBe(false);
  });

  it('lets only Mamas stomp while pointing at the cat', () => {
    expect(canPerform('mamas', 'stomping-pointing-at-cat')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'stomping-pointing-at-cat')).toBe(false);
  });

  it('lets only Mamas lift a water dipper at the ants', () => {
    expect(canPerform('mamas', 'lifting-water-dipper')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'lifting-water-dipper')).toBe(false);
  });

  it('lets only Mamas hold out his hand to shake hands', () => {
    expect(canPerform('mamas', 'shaking-hands')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'shaking-hands')).toBe(false);
  });

  it("lets only the friend hold Mamas's arm back", () => {
    expect(canPerform('friend', 'holding-friends-arm')).toBe(true);
    for (const character of ['mamas', 'mother', 'mochi'] as const) expect(canPerform(character, 'holding-friends-arm')).toBe(false);
  });

  it('lets only the friend slip a folded paper under the door', () => {
    expect(canPerform('friend', 'slipping-paper-under-door')).toBe(true);
    for (const character of ['mamas', 'mother', 'mochi'] as const) expect(canPerform(character, 'slipping-paper-under-door')).toBe(false);
  });

  it('lets only Mamas push the swing', () => {
    expect(canPerform('mamas', 'pushing-swing')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'pushing-swing')).toBe(false);
  });

  it('lets only Mamas grip the swing rope', () => {
    expect(canPerform('mamas', 'gripping-swing-rope')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'gripping-swing-rope')).toBe(false);
  });

  it('lets only Mamas slide down the slide', () => {
    expect(canPerform('mamas', 'sliding-down-slide')).toBe(true);
    for (const character of ['friend', 'mother', 'mochi'] as const) expect(canPerform(character, 'sliding-down-slide')).toBe(false);
  });

  it('lets only Mother turn on the flashlight', () => {
    expect(canPerform('mother', 'turning-on-flashlight')).toBe(true);
    for (const character of ['mamas', 'friend', 'mochi'] as const) expect(canPerform(character, 'turning-on-flashlight')).toBe(false);
  });

  it('lets only Mochi hide behind the sofa', () => {
    expect(canPerform('mochi', 'hiding-behind-sofa')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'hiding-behind-sofa')).toBe(false);
  });

  it('lets only Mochi hide behind the pillow', () => {
    expect(canPerform('mochi', 'hiding-behind-pillow')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'hiding-behind-pillow')).toBe(false);
  });

  it('lets only Mochi jump over the puddle', () => {
    expect(canPerform('mochi', 'jumping-over-puddle')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'jumping-over-puddle')).toBe(false);
  });

  it('lets only Mochi groom its tail', () => {
    expect(canPerform('mochi', 'grooming-tail')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'grooming-tail')).toBe(false);
  });

  it('lets only Mochi push the toy car under the sofa', () => {
    expect(canPerform('mochi', 'pushing-toy-car')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'pushing-toy-car')).toBe(false);
  });

  it('lets only Mochi sit on the swing', () => {
    expect(canPerform('mochi', 'sitting-on-swing')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'sitting-on-swing')).toBe(false);
  });

  it('lets only Mochi chase the drifting leaf', () => {
    expect(canPerform('mochi', 'chasing-leaf')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'chasing-leaf')).toBe(false);
  });

  it('lets only Mochi drink from the water bowl', () => {
    expect(canPerform('mochi', 'drinking-from-bowl')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'drinking-from-bowl')).toBe(false);
  });

  it('lets only Mochi fall into the puddle', () => {
    expect(canPerform('mochi', 'falling-into-puddle')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'falling-into-puddle')).toBe(false);
  });

  it('lets only Mochi wander about lost', () => {
    expect(canPerform('mochi', 'wandering-lost')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'wandering-lost')).toBe(false);
  });

  it('lets only Mochi carry the toothbrush in its mouth', () => {
    expect(canPerform('mochi', 'carrying-toothbrush-in-mouth')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'carrying-toothbrush-in-mouth')).toBe(false);
  });

  it('lets only Mochi chase the leaf over the fence', () => {
    expect(canPerform('mochi', 'chasing-leaf-over-fence')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'chasing-leaf-over-fence')).toBe(false);
  });

  it('lets only Mochi sneeze and roll over in the grass', () => {
    expect(canPerform('mochi', 'sneezing-and-rolling')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'sneezing-and-rolling')).toBe(false);
  });

  it('lets only Mochi chase the toy car and tumble over', () => {
    expect(canPerform('mochi', 'chasing-toy-car-and-tumbling')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'chasing-toy-car-and-tumbling')).toBe(false);
  });

  it('lets only Mochi push the ball to a friend and tumble over', () => {
    expect(canPerform('mochi', 'pushing-ball-to-friend')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'pushing-ball-to-friend')).toBe(false);
  });

  it('lets only Mochi chase its own ribbon round and round', () => {
    expect(canPerform('mochi', 'chasing-own-ribbon')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'chasing-own-ribbon')).toBe(false);
  });

  it('lets only Mochi pull the cold compress off and sleep on it', () => {
    expect(canPerform('mochi', 'sleeping-on-cold-compress')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'sleeping-on-cold-compress')).toBe(false);
  });

  it('lets only Mochi yawn and sneeze at the toothbrush on Mamas lap', () => {
    expect(canPerform('mochi', 'yawning-and-sneezing-at-toothbrush')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'yawning-and-sneezing-at-toothbrush')).toBe(false);
  });

  it('lets only Mochi slide down into the sand and tumble over', () => {
    expect(canPerform('mochi', 'sliding-and-tumbling-in-sand')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'sliding-and-tumbling-in-sand')).toBe(false);
  });

  it('lets only Mochi jump into the laundry basket', () => {
    expect(canPerform('mochi', 'jumping-into-laundry-basket')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'jumping-into-laundry-basket')).toBe(false);
  });

  it('lets only Mochi shake a sock off its head', () => {
    expect(canPerform('mochi', 'shaking-sock-off-head')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'shaking-sock-off-head')).toBe(false);
  });

  it('lets only Mochi stretch and rub Mamas toe', () => {
    expect(canPerform('mochi', 'stretching-and-rubbing-toe')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'stretching-and-rubbing-toe')).toBe(false);
  });

  it('lets only Mochi paw at the ball on the TV screen', () => {
    expect(canPerform('mochi', 'pawing-at-tv-screen')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'pawing-at-tv-screen')).toBe(false);
  });

  it('lets only Mochi dash under the study desk', () => {
    expect(canPerform('mochi', 'dashing-under-desk')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'dashing-under-desk')).toBe(false);
  });

  it('lets only Mochi cover its head with its paws', () => {
    expect(canPerform('mochi', 'covering-head-with-paws')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'covering-head-with-paws')).toBe(false);
  });

  it('lets only Mochi sit in the basket with a ribbon', () => {
    expect(canPerform('mochi', 'sitting-in-basket-with-ribbon')).toBe(true);
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'sitting-in-basket-with-ribbon')).toBe(false);
  });

  it('lets only Mamas stretch and yawn wide on the bed', () => {
    expect(canPerform('mamas', 'yawning-wide')).toBe(true);
    for (const character of ['mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'yawning-wide')).toBe(false);
  });

  it('lets only Mamas watch TV on the sofa hugging a pillow', () => {
    expect(canPerform('mamas', 'watching-tv-hugging-pillow')).toBe(true);
    for (const character of ['mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'watching-tv-hugging-pillow')).toBe(false);
  });

  it('lets only Mamas sneakily peek into the cake box', () => {
    expect(canPerform('mamas', 'peeking-into-box-sneakily')).toBe(true);
    for (const character of ['mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'peeking-into-box-sneakily')).toBe(false);
  });

  it('lets only Mamas climb carefully off the bed', () => {
    expect(canPerform('mamas', 'climbing-off-bed-carefully')).toBe(true);
    for (const character of ['mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'climbing-off-bed-carefully')).toBe(false);
  });

  it('lets only Mamas climb the slide ladder', () => {
    expect(canPerform('mamas', 'climbing-slide-ladder')).toBe(true);
    for (const character of ['mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'climbing-slide-ladder')).toBe(false);
  });

  it('lets only Mamas jump on the bed', () => {
    expect(canPerform('mamas', 'jumping-on-bed')).toBe(true);
    for (const character of ['mother', 'mochi', 'friend'] as const) expect(canPerform(character, 'jumping-on-bed')).toBe(false);
  });

  it('lets everyone but the cat open the front door', () => {
    for (const character of ['mamas', 'mother', 'friend'] as const) expect(canPerform(character, 'opening-door')).toBe(true);
    expect(canPerform('mochi', 'opening-door')).toBe(false);
  });

  it('gives the school bag to the children only', () => {
    expect(canPerform('friend', 'wearing-backpack')).toBe(true);
    expect(canPerform('mamas', 'wearing-backpack')).toBe(true);
    expect(canPerform('mother', 'wearing-backpack')).toBe(false);
    expect(canPerform('mochi', 'wearing-backpack')).toBe(false);
  });
});

describe('characterLooks', () => {
  it('includes the friend with his default colors and the owner overrides', () => {
    const looks = characterLooks({ characterLooks: { friend: { shirt: '#123456' } } } as AppConfig);
    expect(looks.friend.shirt).toBe('#123456');
    expect(looks.friend.hair).toBe(DEFAULT_CHARACTER_LOOKS.friend.hair);
  });
});

describe('faceStyleOf', () => {
  it('draws characters faceless unless the owner chose faces', () => {
    expect(faceStyleOf({} as AppConfig)).toBe('faceless');
    expect(faceStyleOf({ faceStyle: 'faces' } as AppConfig)).toBe('faces');
  });
});

describe('needsHumanVoice with honorifics', () => {
  const story = (narration: string) => ({ type: 'story' as const, narration });

  it('lets the AI voice read a sentence whose only Arabic is the salawat after Rasulullah', () => {
    const scene = story("Ibu jelaskan pelan-pelan, ya. Rasulullah shallallāhu 'alaihi wa sallam bersabda, mimpi yang baik datangnya dari Allah.");
    expect(needsHumanVoice(scene)).toBe(false);
    expect(mixesArabicAndIndonesian(scene)).toBe(false);
  });

  it.each([
    'Nabi Muhammad sallallahu alaihi wasallam sangat sayang anak-anak.',
    'Allah subhānahu wa ta‘ālā Maha Melihat.',
    "Abu Bakar radhiyallāhu 'anhu adalah sahabat Nabi.",
    "Nabi Musa 'alaihis-salām berdoa kepada Allah.",
  ])('does not count the honorific in "%s" as a recitation', (narration) => {
    expect(needsHumanVoice(story(narration))).toBe(false);
  });

  it('still asks for a human voice when a real recitation follows the honorific', () => {
    const scene = story("Rasulullah shallallāhu 'alaihi wa sallam mengajarkan: A'ūdzu billāhi minasy-syaithānir-rajīm.");
    expect(needsHumanVoice(scene)).toBe(true);
  });
});

describe('scenesReadingHadith', () => {
  const hadith: Evidence = {
    type: 'hadits',
    arabicText: 'لَا تَغْضَبْ وَلَكَ الْجَنَّةُ',
    latin: "Laa taghdhab wa lakal jannah",
    translation: 'Jangan marah, bagimu surga',
    source: 'HR. Thabrani',
  };
  const prayer: Evidence = { type: 'doa', arabicText: 'بِسْمِ اللَّهِ', latin: 'Bismillaahirrahmaanirrahiim', translation: 'Dengan nama Allah', source: 'QS. Al-Fatihah: 1' };

  const story = (narration: string) => ({ type: 'story' as const, narration });

  it('finds a scene that reads the hadith in Latin letters', () => {
    expect(scenesReadingHadith([story('Ayo dengar.'), story('Laa taghdhab, wa lakal jannah!')], [hadith])).toEqual([2]);
  });

  it('finds a scene that reads the hadith in Arabic letters', () => {
    expect(scenesReadingHadith([story('لا تغضب ولك الجنة')], [hadith])).toEqual([1]);
  });

  it('lets a scene give only the source and the meaning', () => {
    expect(scenesReadingHadith([story('Rasulullah bersabda, artinya: jangan marah, bagimu surga. Hadits riwayat Thabrani.')], [hadith])).toEqual([]);
  });

  it('leaves the recitation of prayers and verses alone', () => {
    expect(scenesReadingHadith([story('Bismillaahirrahmaanirrahiim')], [prayer])).toEqual([]);
  });

  it('still lets a prayer taught by a hadith be recited', () => {
    const rainPrayer: Evidence = { type: 'hadits', latin: "Allāhumma shayyiban nāfi'ā", translation: 'Ya Allah, turunkan hujan yang bermanfaat', source: 'HR. Bukhari no. 1032' };
    expect(scenesReadingHadith([story("Allahumma shayyiban naafi'aa!")], [rainPrayer])).toEqual([]);
  });

  it('leaves prayer scenes alone', () => {
    expect(scenesReadingHadith([{ type: 'prayer', narration: 'Laa taghdhab wa lakal jannah' }], [hadith])).toEqual([]);
  });
});

describe('hadithRecitedFeedback', () => {
  it('names the scenes and asks for the source and meaning only', () => {
    const feedback = hadithRecitedFeedback([2, 5]);
    expect(feedback).toContain('Scene 2, 5');
    expect(feedback).toContain('artinya');
  });
});

describe('speaking a hadith by its meaning', () => {
  it('lets the AI voice read the meaning of a hadith shown on a card without Latin', () => {
    const scene = { type: 'prayer' as const, narration: "Beliau bersabda, artinya: 'Jangan marah.'", prayer: { arabic: 'لَا تَغْضَبْ', latin: '' } };
    expect(needsHumanVoice(scene)).toBe(false);
  });

  it('still asks for a recording when that card scene reads Arabic aloud', () => {
    const scene = { type: 'prayer' as const, narration: 'Lā taghḍab.', prayer: { arabic: 'لَا تَغْضَبْ', latin: '' } };
    expect(needsHumanVoice(scene)).toBe(true);
  });
});

describe('opensWithGreeting', () => {
  it('finds a greeting in the first scene, also after the hook', () => {
    expect(opensWithGreeting([{ narration: "Byuur! Ombak dingin menyentuh kaki Mamas! Assalamu'alaikum, adik-adik!" }])).toBe(true);
    expect(opensWithGreeting([{ narration: 'Halo teman-teman, hari ini kita belajar wudhu.' }])).toBe(true);
    expect(opensWithGreeting([{ narration: 'Assalamualaikum! Mamas pulang.' }])).toBe(true);
  });

  it('accepts a hook alone, and a greeting later in the story', () => {
    expect(opensWithGreeting([{ narration: 'DUAR! DUAR! Mamas terlonjak bangun di tengah malam.' }, { narration: "Assalamu'alaikum, Bu!" }])).toBe(false);
    expect(opensWithGreeting([])).toBe(false);
  });
});

describe('nextPartToRecord', () => {
  // scenes 1-3 read by the AI voice, 4 and 6 recitations the owner reads, 5 read by the AI voice
  const ai = [true, true, true, false, true, false];

  it('opens on the first recitation, not on a scene the AI voice reads', () => {
    expect(nextPartToRecord([false, false, false, false, false, false], ai, -1)).toBe(3);
  });

  it('moves on to the next recitation after a save, wrapping round', () => {
    expect(nextPartToRecord([false, false, false, true, false, false], ai, 3)).toBe(5);
    expect(nextPartToRecord([false, false, false, false, false, true], ai, 5)).toBe(3);
  });

  it('stays put when every recitation is recorded', () => {
    expect(nextPartToRecord([false, false, false, true, false, true], ai, 5)).toBe(5);
    expect(nextPartToRecord([true, true], [false, false], -1)).toBe(0);
  });
});

describe('maxVolumeDb', () => {
  it('reads the loudest level, also silence', () => {
    expect(maxVolumeDb('[Parsed_volumedetect_0] mean_volume: -25.2 dB\n[Parsed_volumedetect_0] max_volume: -6.6 dB')).toBe(-6.6);
    expect(maxVolumeDb('max_volume: -91.0 dB')).toBe(-91);
    expect(maxVolumeDb('max_volume: -inf dB')).toBe(Number.NEGATIVE_INFINITY);
    expect(maxVolumeDb('no audio')).toBeUndefined();
  });
});
