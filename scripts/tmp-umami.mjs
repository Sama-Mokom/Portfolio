const html = await (await fetch("https://samamokom.dev/")).text();

const hasId = html.includes("53af9aa7-911f-4e0f-ad64-fc708e15bdb9");
const idOccurrences = (html.match(/53af9aa7-911f-4e0f-ad64-fc708e15bdb9/g) || []).length;
const domOccurrences = (html.match(/data-domains/g) || []).length;
const domIdx = html.indexOf("data-domains");
const around = domIdx >= 0 ? html.slice(domIdx, domIdx + 60) : "n/a";

console.log("tracker script referenced :", html.includes("cloud.umami.is/script.js"));
console.log("website id present        :", hasId);
console.log("website id occurrences    :", idOccurrences);
console.log("data-domains occurrences  :", domOccurrences);
console.log("context around data-domains:", JSON.stringify(around));
