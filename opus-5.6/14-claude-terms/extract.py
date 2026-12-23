import sys,re,html
s=open(sys.argv[1],encoding='utf8').read()
s=re.sub(r'<(script|style)\b.*?</\1>','',s,flags=re.S)
s=re.sub(r'<(/?)(p|h\d|li|div|br|ul|ol)\b[^>]*>','\n',s)
s=html.unescape(re.sub(r'<[^>]+>','',s))
print('\n'.join(l.strip() for l in s.split('\n') if l.strip()))
