// The files of a page's result module, as [[name, Buffer] …].
// They cross to Node one by one as base64: a list of numbers for a large set (SPECULATE: 8 WAVs, 17 MB) is more than the
// browser connection takes in one message, and Playwright then reports "Execution context was destroyed".
module.exports = async function pageFiles(page, moduleId) {
  const names = await page.evaluate(id => CDP.page.module(id).files().map(f => f.name), moduleId), files = [];
  for (let i = 0; i < names.length; i++) {
    const text = await page.evaluate(([id, k]) => new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(new Blob([CDP.page.module(id).files()[k].bytes]));
    }), [moduleId, i]);
    files.push([names[i], Buffer.from(text.slice(text.indexOf(',') + 1), 'base64')]);
  }
  return files;
};
