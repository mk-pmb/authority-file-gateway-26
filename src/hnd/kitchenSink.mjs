// -*- coding: utf-8, tab-width: 2 -*-

import getOwn from 'getown';


const EX = {
  alwaysFalse() { return false; },
  flatMergeObj(a, b) { return (b ? { ...a, ...b } : a); },
  oneLineJson(x) { return JSON.stringify(x, null, 2).replace(/\n\s*/g, ' '); },
  sTrim(s) { return String(s || '').trim(); },
};


EX.insertUrlSlots = (function compile() {
  const ins = function insertUrlSlots(urlTpl, slotsDict) {
    const slotRgx = /%(Q|R)(?:(\w)|<(\w+)>)/g;
    return urlTpl.replace(slotRgx, ins.slotFmt.bind(null, slotsDict));
  };
  Object.assign(ins, {
    fmtQ: encodeURIComponent,
    fmtR: String,
    slotFmt(slotsDict, fullMatch, fmtStyle, shortSlotName, longSlotName) {
      const fmtImpl = ins['fmt' + fmtStyle];
      if (!fmtImpl) { return fullMatch; }
      const slotName = (shortSlotName || longSlotName);
      const slotVal = getOwn(slotsDict, slotName, '');
      return fmtImpl(slotVal);
    },
  });
  return ins;
}());


export default EX;
