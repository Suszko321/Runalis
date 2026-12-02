const classRow = '[data-creator-field="class"]';
const creatorTestOrigin = process.env.RUNALIS_CREATOR_TEST_ORIGIN || 'http://127.0.0.1:8768';

async function currentCreatorClass(page) {
  return page.locator('#characterCreatorOverlay.active').evaluate(overlay => overlay.__creatorWorkingState.classId);
}

async function nextCreatorClass(page, interaction) {
  const button = page.locator(classRow).getByRole('button', { name: 'Next Class' });
  await button[interaction]();
}

async function chooseCreatorClass(page, classId, interaction = 'click') {
  await page.locator(classRow).waitFor();
  const start = await currentCreatorClass(page);
  let selected = start;
  while (selected !== classId) {
    await nextCreatorClass(page, interaction);
    selected = await currentCreatorClass(page);
    if (selected === start) throw Error(`Class ${classId} is unavailable`);
  }
}

async function listCreatorClasses(page) {
  const start = await currentCreatorClass(page);
  const classes = [start];
  await nextCreatorClass(page, 'click');
  let selected = await currentCreatorClass(page);
  while (selected !== start) {
    if (classes.includes(selected)) throw Error('Class selector did not cycle back');
    classes.push(selected);
    await nextCreatorClass(page, 'click');
    selected = await currentCreatorClass(page);
  }
  return classes;
}

module.exports = { classRow, creatorTestOrigin, chooseCreatorClass, listCreatorClasses };
