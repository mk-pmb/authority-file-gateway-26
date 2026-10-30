// -*- coding: utf-8, tab-width: 2 -*-

import axios from 'axios';
import httpErrors from '@ubhd-as22/http-server-base/src/httpErrors.mjs';
import loMapValues from 'lodash.mapvalues';

import learnCatalogFromCfgDict from './learnCatalogFromCfgDict.mjs';
import kisi from './kitchenSink.mjs';


const {
  badGateway,
  badRequest,
  gatewayTimeout,
} = httpErrors.throwable;



const {
  alwaysFalse,
  flatMergeObj,
  insertUrlSlots,
  oneLineJson,
  sTrim,
} = kisi;


(function warnProxyVars() {
  const vars = [
    'https_proxy',
  ].map(p => [p, p.toUpperCase()]).flat();
  const have = vars.filter(p => process.env[p]).join(', ');
  if (!have) { return; }
  const m = ('Found environment variable(s) [' + have
      + '] which will interfere with axios.');
  throw new Error(m);
}());


const EX = {
  routeName: 'proxycat',

  flavors: new Map(), /* To avoid cyclical dependency,
    we let proxycat modules register themselves here. */


  async learnCatalogTopLevel(learnCtx, mustPopCfgMeta) {
    const { state } = learnCtx;
    loMapValues({
      defaultUpstreamTimeoutSec: 'pos num',
    }, function copy(rule, key) { state[key] = mustPopCfgMeta(rule, key); });
  },


  async learnOneCfgKey(learnCtx, catName, mustPop) {
    const { state } = learnCtx;
    const flavorName = mustPop('nonEmpty str', 'flavor', catName);
    const flavorImpl = EX.flavors.get(flavorName);
    if (!flavorImpl) {
      const msg = ('Proxy catalog ' + catName
        + ' uses unsupported proxy flavor ' + flavorName);
      throw new Error(msg);
    }
    const catInfo = { catName, flavorName };
    state.knownCatalogs.set(catName, catInfo);
    const subCtx = { ...learnCtx, catInfo };

    let val = mustPop('pos num | undef | nul', 'upstreamTimeoutSec');
    val ||= state.defaultUpstreamTimeoutSec;
    const upstreamTimeoutMsec = (+val || 0) * 1e3;

    catInfo.axiosConfig = {
      timeout: upstreamTimeoutMsec,
    };

    await (flavorImpl.learnConfig
      || EX.defaultMinimalLearnConfig)(subCtx, mustPop);
    mustPop.expectEmpty();
    // subCtx.learnSubDict(mustPop, 'upstream', EX.learnUpstream);
  },


  async defaultMinimalLearnConfig(learnCtx, popGndSpec) {
    const { catInfo } = learnCtx;
    loMapValues({
      apiUrl: 'nonEmpty str | nonEmpty ary',
      subject: 'nonEmpty dictObj',
    }, function copy(rule, key) { catInfo[key] = popGndSpec(rule, key); });
    if (Array.isArray(catInfo.apiUrl)) {
      catInfo.apiUrl = catInfo.apiUrl.join('');
    }
  },


  async searchHndImpl(searchReqCtx) {
    const srCtx = { ...searchReqCtx };
    const { catInfo, logCkp, qryParsed } = srCtx;
    const { flavorName } = catInfo;
    const flavorImpl = EX.flavors.get(flavorName);

    if (qryParsed.o && (!flavorImpl.canPaginate)) {
      throw badRequest('This catalog does not support pagination.');
    }

    srCtx.replyMeta = {
      query: qryParsed,
      nSkipped: (flavorImpl.canPaginate && qryParsed.o),
      nFound: null, // once we detect it, it should cap nSkipped, too.
      nTotalCatalogItems: null,
      upstreamRequestDurationSec: 0,
    };
    if (catInfo.subject) { srCtx.replyMeta.subject = catInfo.subject; }
    if (qryParsed.s.length < (+flavorImpl.searchTermMinLengh || 0)) {
      return [srCtx.replyMeta];
    }

    const qryOvr = await (flavorImpl.decideQueryOverrides
      || alwaysFalse)(srCtx);
    srCtx.proxyReq = {
      method: 'GET',
      url: insertUrlSlots(catInfo.apiUrl, flatMergeObj(qryParsed, qryOvr)),
      responseType: 'json',
      onFailLogDetails: logCkp,
    };
    await (flavorImpl.adjustProxyReq || alwaysFalse)(srCtx);

    const axiosResult = (srCtx.proxyReq && (await (flavorImpl.sendProxyReq
      || EX.axiosRequest)(srCtx)));
    srCtx.replyData = axiosResult.data;
    const duraSec = axiosResult.duration / 1e3;
    srCtx.replyMeta.upstreamRequestDurationSec = duraSec;
    const replyList = ((flavorImpl.fmtReplyData || alwaysFalse)(srCtx)
      || (flavorImpl.fmtBadUpstreamDataErr || alwaysFalse)(srCtx)
      || EX.fmtBadUpstreamDataErr(srCtx));
    return [srCtx.replyMeta].concat(replyList);
  },


  async axiosRequest(searchReqCtx) {
    const {
      onFailLogDetails,
      ...arq
    } = {
      method: 'GET',
      url: 'https://missing.url.invalid/',
      // data: // request body

      onFailLogDetails: alwaysFalse,

      ...searchReqCtx.catInfo.axiosConfig,
      ...searchReqCtx.proxyReq,
    };
    try {
      const axiosResult = await axios(arq);
      return axiosResult;
    } catch (caught) {
      if (caught.name !== 'AxiosError') { throw caught; }
      let msg = sTrim(caught.message);
      if (caught.code) { msg = caught.code + (msg && ': ') + msg; }
      if (caught.response) {
        console.debug('Axios Error has response:',
          Object.keys(caught.response));
      }
      onFailLogDetails('ProxyCat axiosRequest failure:', msg,
        'while trying to', arq.method, arq.url);
      const err = (caught.response ? badGateway : gatewayTimeout)(msg);
      throw err;
    }
  },


  fmtBadUpstreamDataErr(searchReqCtx) {
    return {
      'dc:identifier': searchReqCtx.proxyReq.url,
      'dc:title': 'Lobid API Error',
      'dc:description': oneLineJson(searchReqCtx.replyData),
    };
  },



};





EX.install = learnCatalogFromCfgDict.install.bind(null, EX);


export default EX;
