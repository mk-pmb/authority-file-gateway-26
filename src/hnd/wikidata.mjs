// -*- coding: utf-8, tab-width: 2 -*-

import proxyCat from './proxyCat.mjs';


const EX = {

  canPaginate: true,


  fmtReplyData(searchReqCtx) {
    const list = searchReqCtx.replyData.results;
    if (!Array.isArray(list)) { return; }
    const baseUrl = searchReqCtx.catInfo.subject['as:homepage'];
    return list.map(function fmt(orig) {
      return {
        'dc:identifier': baseUrl + orig.id,
        'dc:title': orig?.['display-label']?.value || '',
        'dc:description': orig?.description?.value || '',
      };
    });
  },


  recoverFromAxiosErr(caught) {
    console.error('Wikidata error:', caught?.response);
    return caught?.response;
  },


};




proxyCat.flavors.set('wikidata', EX);

export default EX;
