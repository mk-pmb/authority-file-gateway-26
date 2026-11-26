// -*- coding: utf-8, tab-width: 2 -*-

import proxyCat from './proxyCat.mjs';


const EX = {

  canPaginate: false,
  searchTermMinLengh: 4,


  fmtReplyData(searchReqCtx) {
    const data = searchReqCtx.replyData;
    if (!Array.isArray(data)) { return; }
    const [, foundNames, foundTypes, foundURLs] = data;
    return foundNames.map(function fmt(origName, idx) {
      return {
        'dc:identifier': foundURLs[idx],
        'dc:title': origName,
        'dc:description': foundTypes[idx],
      };
    });
  },


};




proxyCat.flavors.set('gbv-opensearch', EX);

export default EX;
