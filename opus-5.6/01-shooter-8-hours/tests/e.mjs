export default async ({ ev, o, step }) => { if (o.n) await step(+o.n); console.log(await ev(o.e)); };
