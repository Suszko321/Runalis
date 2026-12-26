// Scripted dialogue shown outside the normal conversation panel.
export const assaultCalls={
  crossing:['Old Guard Verran','Verran rings the baggage bell. “This way! The lower road is still open!”'],
  sealGuard:['First Cantor','“Cut the last chain!” The cantor raises the captain’s standard beside the reliquary.']
};

export const healingBeats=[
  [0,'Callworth: “There is food for those who have not eaten. We will stay until everyone has been seen.”'],
  [5,'Neria places her hand on the child’s forehead. The coughing gradually subsides.'],
  [10,'The elderly man draws an easier breath. “I can speak again.” His wife begins to cry.'],
  [15,'The marked villager whispers: “The gate opens where the light falls.” Mael opens his notebook.']
];
export const healingSpeakers=['Cardinal Callworth',null,'Elderly Patient','Marked Villager'];

// The five spoken captions and one silent beat share the existing 18 seconds.
export const ritualTimes=[0,2.85,6.35,10.65,13,13.6,18];
export const ritualLines=[
  'Seal-Keeper: “The caravan key is seated. The prison answers.”',
  'First Cantor: “Then keep your places. We promised our lives, not another offering.”',
  'Ash Marshal: “The survivor! Shall I—”  First Cantor: “No. The seal is drinking. There is no stopping now.”',
  'Last Cantor: “Let the witness remember who opened the way.”',
  'The leaders burn. Their bodies collapse; four streams of fire converge above the royal dais.',
  'Malakar: “Four lives to turn a key. And they thought that purchased a sovereign.”'
];
export const malakarIntro='Malakar: “You followed the stolen cargo from Orrakai, through the poisoned fields and the ruined chapel. You have undone their work at every turn. Will you finish it here?”';
export const malakarReplies={
  defy:'You stopped their wagons and broke their road cells. Good. Stand by what you have done.',
  ritual:'They offered their lives knowingly. They mistook a price paid for a debt owed.',
  relic:'A key cut to fit a prison. Your caravan carried it; their hands turned it. Now it is broken.'
};
export const malakarHandoff=reply=>'Malakar: “'+reply+'”  His mantle opens. “Show me what your conviction is worth.”';
export const malakarLastWords='Malakar’s mantle splits. The royal seal fractures, and the chamber’s fire bows inward. “Stay. There is something you must hear.”';
