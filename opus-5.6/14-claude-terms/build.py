"""Builds index.html. Stops if any quote is not word-for-word in the saved documents."""
import re,html,base64,pathlib,urllib.parse
D=pathlib.Path(__file__).parent; S=D/'source'
terms=(S/'terms.txt').read_text(); aup=(S/'aup.txt').read_text()
E=html.escape

# (headline, section, [quote parts], plain words, what to do)
GROUPS=[
("Signing up",[
 ("Using Claude is the signature","Introduction",["By accessing our Services, you agree to these Terms."],
  "There is no separate moment of signing. Later changes work the same way: they can post new terms on their website, and if you keep using Claude you have accepted them.",""),
]),
("Your chats",[
 ("Turning training off leaves two gaps","Section 4",["Even if you opt out, we will use Materials for model training when: (1) you provide Feedback to us regarding any Materials, or (2) your Materials are flagged for safety review"],
  "Your chats can train Claude unless you opt out. Even after that, chats you rate and chats flagged by safety checks are still used. One thumbs up or down stores the conversation it belongs to.",
  "Opt out in your account settings, and do not rate private chats."),
 ("They can choose to report you to the police","Section 12",["We reserve the right, at our sole discretion, to report information from or about you, including but not limited to Inputs, Outputs, or Actions to law enforcement."],
  "Inputs are what you type, Outputs are what Claude answers. This sentence does not ask for a court order, or promise to tell you. The separate Privacy Policy is narrower: it speaks of a good-faith belief that sharing is reasonably necessary, for example to prevent serious harm.",""),
 ("Your boss may get into a work-email account","Section 2",["the organization’s administrator may be able to monitor and control the Account, including having access to Materials"],
  "If you signed up with an address your employer owns, your account can be linked to the company’s. Its admin may then see your chats. Anthropic says it will tell you first, unless your employer has told you or is responsible for telling you.",
  "Use a personal address for personal chats."),
]),
("When something goes wrong",[
 ("What Claude does counts as done by you","Section 4",["You are responsible for all Inputs you submit to our Services and all Actions."],
  "Actions are things Claude does on your behalf, such as working in your software or handling your data. If it makes a mistake there, the contract puts the responsibility on you.",
  "Check before you let it send, delete or pay for anything."),
 ("The most they agree to owe you is tiny","Section 11",["THE GREATER OF THE AMOUNT YOU PAID TO US","IN THE SIX MONTHS PRECEDING","AND $100"],
  "However large your loss, their total limit is what you paid in the last six months, or $100 if that is more. On a free account it is $100. Some countries do not allow limits like this, and the Terms say so.",""),
 ("You may have to pay their lawyers","Section 11",["YOU AGREE TO INDEMNIFY AND HOLD HARMLESS THE ANTHROPIC PARTIES","INCLUDING REASONABLE ATTORNEYS’ FEES AND COSTS","YOUR ACCESS TO, USE OF, OR ALLEGED USE OF THE SERVICES"],
  "If your use of Claude leads to a claim against Anthropic, you agree to cover the cost. The $100 limit above protects them only. The Terms set no limit on what you could owe.",""),
 ("You give up claims under your own country’s law","Section 13",["By accessing our Services, you waive any claims that may arise under the laws of other jurisdictions."],
  "Disputes go to courts in San Francisco, under California law. Many countries do not let a contract take away consumer rights, so this may not fully hold where you live.",""),
 ("You agree in advance not to fight a court order","Section 13",["You waive any opposition to such injunctive relief, as well as any demand that we prove actual damage"],
  "Injunctive relief is a court order to stop doing something. If you break the usage rules in Section 3, they can ask for one, and you have already agreed not to object or to ask for proof of harm.",""),
]),
("What you may not do",[
 ("No using Claude to pick investments","Section 3",["To rely upon the Services, the Materials, or the Actions to buy or sell securities or to provide or receive advice about securities"],
  "This is on the list of forbidden uses. Asking which shares to buy, and acting on the answer, breaks the contract. The same line covers commodities and other financial products.",""),
 ("No building a rival","Section 3",["To develop any products or services that compete with our Services"],
  "You may not use Claude to make something that competes with it, to train an AI model, or to resell access. The Terms never say what counts as competing.",""),
]),
("Your account and money",[
 ("They can cut you off without warning or refund","Section 12",["at any time without notice to you if we believe that you have breached these Terms","you will not be entitled to any refund"],
  "Believing you broke the rules is enough to suspend you. If they close your access for a violation, you lose what you paid, and they may delete your chats. The Terms mention an appeal route in their support center.",
  "Keep your own copy of anything you need."),
 ("Cancel earlier than you think","Section 6",["cancel your subscription at least 24 hours before the last day of the Initial Term or any Renewal Term"],
  "In their own example, a month that starts on January 25 must be cancelled by February 23. You get no refund, but you keep access until the paid period ends. If you bought it in an app store, you cancel there.",
  "Set a reminder two days before renewal."),
]),
]
RULES=[
 ("Be decent to Claude",["Engage in sustained and needless abusive or cruel behavior toward our models"],"Long, pointless cruelty to the AI itself is on the forbidden list."),
 ("Do not pass off its work as yours",["Plagiarize or submit AI-assisted work without proper permission or attribution"],"Handing in AI-assisted homework or work where that is not allowed breaks this contract too, as well as your school’s or employer’s rules."),
 ("No erotic chats",["Engage in erotic chats"],"It is a flat ban, listed with other sexual content. It makes no exception for private chats between you and Claude."),
]
GOOD=[
 ("What Claude writes for you is yours",["we assign to you all of our right, title, and interest—if any—in Outputs"],"They hand over whatever rights they have, as long as you follow the Terms. “If any” matters: in some places nobody owns text written by AI."),
 ("You can still go to court",None,"Many online contracts make you settle disputes in private. The words “arbitration”, “class action” and “jury” appear nowhere in these Terms."),
 ("A price rise comes with a warning",["we will inform you at least 30 days in advance of the change"],"This covers subscriptions. The price cannot change in the middle of a period you have paid for."),
 ("If they end your plan for another reason, you get money back",["we will refund you, on a pro rata basis"],"You get the unused part, if you broke no rule and bought the plan on their website."),
]

for g,items in GROUPS:
  for it in items:
    for q in it[2]: assert terms.count(q)==1,(terms.count(q),q)
for r in RULES:
  for q in r[1]: assert aup.count(q)==1,q
for r in GOOD:
  for q in r[1] or []: assert terms.count(q)==1,q

# ---- real line positions from the official PDF
norm=lambda t:re.sub(r'\s','',t).translate(str.maketrans('“”‘’','""\'\''))
pages=[];chars=[];owner=[];words=[]
for pi,p in enumerate(re.findall(r'<page .*?</page>',(S/'bbox.xml').read_text(),re.S)):
  L=[]
  for ln in re.findall(r'<line .*?</line>',p,re.S):
    ws=[(float(a),float(b),float(c),float(d),html.unescape(t)) for a,b,c,d,t in re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>',ln)]
    li=(min(w[0] for w in ws),ws[0][1],max(w[2] for w in ws),ws[0][3]); L.append(li)
    for w in ws:
      for ch in norm(w[4]): chars.append(ch);owner.append(len(words))
      words.append((pi,len(L)-1,w))
  pages.append(L)
text=''.join(chars)
def locate(q):
  n=norm(q); assert text.count(n)==1,('PDF',text.count(n),q)
  i=text.find(n); seen={}
  for k in range(owner[i],owner[i+len(n)-1]+1):
    pi,l,w=words[k]; a=seen.get((pi,l)); seen[(pi,l)]=(min(a[0],w[0]),w[1],max(a[2],w[2]),w[3]) if a else w[:4]
  return seen

marks=[[] for _ in pages]; tags=[[] for _ in pages]; n=0; body=''
def quote(qs): return '<blockquote>'+' <span class="gap">…</span> '.join(f'<mark>{E(q)}</mark>' for q in qs)+'</blockquote>'
for g,items in GROUPS:
  rows=''
  for h,sec,qs,plain,do in items:
    n+=1; first=None
    for q in qs:
      for (pi,l),b in locate(q).items():
        marks[pi].append(b)
        if first is None: first=(pi,(b[1]+b[3])/2)
    tags[first[0]].append([first[1]/792*100,n,h])
    rows+=f'''<article id="c{n}"><div class="say"><h3><span class="n">{n}</span>{E(h)}</h3><p>{E(plain)}</p>{f'<p class="do"><b>Do this:</b> {E(do[0].lower()+do[1:])}</p>' if do else ''}</div><div class="src">{quote(qs)}<p class="ref">{sec}, page {first[0]+1} of the PDF</p></div></article>'''
  body+=f'<section class="group"><h2>{E(g)}</h2><div>{rows}</div></section>'

thumbs=''
for pi,L in enumerate(pages):
  svg=''.join(f'<rect class="hl" x="{a-3:.0f}" y="{b-4:.0f}" width="{c-a+6:.0f}" height="{d-b+8:.0f}"/>' for a,b,c,d in marks[pi])
  svg+='<path d="'+''.join(f'M{a:.0f} {(b+d)/2:.0f}H{c:.0f}' for a,b,c,d in L if d-b<30)+'"/>'
  svg+=''.join(f'<rect class="big" x="{a:.0f}" y="{b+8:.0f}" width="{c-a:.0f}" height="{d-b-16:.0f}"/>' for a,b,c,d in L if d-b>=30)
  ts=sorted(tags[pi]); last=-99; t=''
  for y,k,h in ts:
    y=max(y,last+28); last=y
    t+=f'<a href="#c{k}" style="top:{y:.1f}%" title="{E(h)}" aria-label="{k}: {E(h)}">{k}</a>'
  thumbs+=f'<li><svg viewBox="0 0 612 792" aria-hidden="true">{svg}</svg>{t}</li>'
words_n=len(re.search(r'Welcome to Anthropic!.*?laws of other jurisdictions\.',terms,re.S)[0].split())
def small(items): return ''.join(f'<div><h3>{E(h)}</h3>{quote(q) if q else ""}<p>{E(p)}</p></div>' for h,q,p in items)
out=(D/'template.html').read_text()
for k,v in dict(FONT=base64.b64encode((D/'fonts/libre-franklin.woff2').read_bytes()).decode(),THUMBS=thumbs,BODY=body,RULES=small(RULES),GOOD=small(GOOD),WORDS=f'{round(words_n,-2):,}',COUNT=str(n),PAGES=str(len(pages))).items(): out=out.replace('{{'+k+'}}',v)
assert '{{' not in out
(D/'index.html').write_text(out); print('ok',n,'findings',words_n,'words',len(out)//1024,'KB')
