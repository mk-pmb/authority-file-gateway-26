// -*- coding: utf-8, tab-width: 2 -*-

import getOwn from 'getown';


import proxyCat from './proxyCat.mjs';


const EX = {

  canPaginate: true,


  decideQueryOverrides(searchReqCtx) {
    const { qryParsed } = searchReqCtx;
    const ovr = {
      r: getOwn(EX.suggestionsSortParam, qryParsed.r, ''),
    };
    return ovr;
  },


  fmtReplyData(searchReqCtx) {
    const data = searchReqCtx.replyData;
    return Array.isArray(data) && data.map(function fmt(orig) {
      const [title, firstHintSep, ...hints] = String(orig?.label
        || '').split(/(\s+\|\s+)/);
      const item = { 'dc:identifier': orig.id, 'dc:title': title };
      if (firstHintSep) { item['dc:description'] = hints.join(''); }
      return item;
    });
  },


  suggestionsSortParam: {
    az: '&sort=preferredName.keyword:asc',
    za: '&sort=preferredName.keyword:desc',
  },



};




proxyCat.flavors.set('lobid-gnd', EX);

export default EX;
