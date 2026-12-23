export default async ({ shot, ev, step }) => {
  const f = () => ev('G.R.post.uniforms.expo.value/G.eyeK'); await step(5), await shot("bri"); const a = await f(); await ev('G.opt.bri=1.5; void 0'); await step(5), await shot("bri"); const b = await f(); console.log('ratio', b / a);
};
