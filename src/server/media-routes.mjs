import { referenceGuide } from '../game/reference.mjs';
import { cardImageKeys, cardImageResolver } from '../media/card-images.mjs';
import { getSkin, skinDetails, skinOptions } from '../../wujiang/pifu/index.mjs';
import { createAssetResolver } from '../../wujiang/pifu/assets.mjs';
import { heroPackCatalog } from '../../wujiang/selection.mjs';
import { publicDirectory, lanUrls } from './config.mjs';
import { RequestError, json, sendFile } from './http.mjs';

export function createMediaRoutes(cacheDir) {
  const resolveAsset = createAssetResolver(publicDirectory,cacheDir);
  const resolveCard = cardImageResolver(publicDirectory,cacheDir);
  const localMedia = {
    cards: cardImageKeys,
    voices: true,
    skinOptions,
  };

  return async function handle(req, res, pathname, searchParams) {
    if (pathname === '/api/info' && req.method === 'GET') {
      json(res, 200, { urls: lanUrls(req.socket.localPort) });
      return true;
    }
    if (pathname === '/api/guide' && req.method === 'GET') {
      json(res, 200, referenceGuide());
      return true;
    }
    if (pathname === '/api/hero-packs' && req.method === 'GET') {
      json(res, 200, heroPackCatalog());
      return true;
    }
    if (pathname === '/api/local-media' && req.method === 'GET') {
      json(res, 200, localMedia);
      return true;
    }
    if (pathname === '/api/card-image') {
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new RequestError(405,'不支持此请求方式');
      const media = await resolveCard(searchParams.get('key')).catch(() => {
        throw new RequestError(503,'主机暂时无法读取这张牌图，请稍后重试');
      });
      if (!media) throw new RequestError(404,'没有这张牌图');
      await sendFile(req,res,media.filename,media.type,true);
      return true;
    }
    if (pathname === '/api/hero-media' || pathname === '/api/skin-asset') {
      const asset = pathname === '/api/skin-asset';
      if (req.method !== 'GET' && !(asset && req.method === 'HEAD')) throw new RequestError(405,'不支持此请求方式');
      const hero = searchParams.get('hero');
      const skin = getSkin(hero,searchParams.get('skin') ?? 'classic');
      if (!skin) throw new RequestError(404,'没有这个武将或皮肤');
      if (!asset) { json(res,200,skinDetails(hero,skin)); return true; }
      const file = searchParams.get('file') ?? '';
      if (file !== 'portrait' && !/^(0|[1-9]\d{0,3})$/.test(file)) throw new RequestError(404,'没有这项皮肤素材');
      const media = await resolveAsset(hero,skin,file).catch(() => {
        throw new RequestError(503,'主机无法读取此素材，请检查本地素材文件后重试');
      });
      if (!media) throw new RequestError(404,'没有这项皮肤素材');
      if (file === 'portrait') {
        res.setHeader('X-SGS-Portrait-Skin', skin.portraitSkinId);
        res.setHeader('X-SGS-Portrait-Fallback', skin.portraitFallback ? '1' : '0');
      }
      await sendFile(req,res,media.filename,media.type,true);
      return true;
    }
    return false;
  };
}
