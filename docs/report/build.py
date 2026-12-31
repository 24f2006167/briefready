"""Builds the final product PDF with headless Chrome (macOS, uses the Avenir Next system font).

python3 docs/report/build.py [live-url] [repo-url]
"""
import pathlib, subprocess, sys, tempfile

HERE = pathlib.Path(__file__).resolve().parent
live, repo = (sys.argv[1:] + ["", ""])[:2]
links = "".join(f'<div><b>{n}</b><br><a style="color:#ffdf3d" href="{u}">{u.removeprefix("https://")}</a></div>' for n, u in (("Try it", live), ("Source code", repo)) if u)

page_no = 0
def page(title, body, cls="", lead="", foot=""):
    """One 1280 x 720 page. Everything in body is placed by x and y."""
    global page_no
    page_no += 1
    head = (f"<h2>{title}</h2>" if title else "") + (f'<p class="l">{lead}</p>' if lead else "")
    return f'<section id="p{page_no}" class="p {cls}">{head}{body}<div class="ft"><span>BriefReady, Team Hack2skill</span><span>{foot}</span><span>{page_no}</span></div></section>'

def box(x, y, w, h, html, cls="", style=""):
    return f'<div class="b {cls}" style="left:{x}px;top:{y}px;width:{w}px;{f"height:{h}px;" if h else ""}{style}">{html}</div>'

def shot(x, y, w, h, name, alt, pos="top left"):
    return f'<img class="s" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;object-position:{pos}" src="../images/{name}.png" alt="{alt}">'

def lines(*paths, color="#2a1147", width=3):
    """Arrows. Each path is SVG path data, or (path data, color, dashed)."""
    out = ""
    for p in paths:
        d, c, dash = p if isinstance(p, tuple) else (p, color, False)
        out += f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{width}" {"stroke-dasharray=\'8 6\'" if dash else ""} marker-end="url(#a{c[1:]})"/>'
    colors = {(p[1] if isinstance(p, tuple) else color) for p in paths}
    heads = "".join(f'<marker id="a{c[1:]}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="{c}"/></marker>' for c in sorted(colors))
    return f'<svg class="w" viewBox="0 0 1280 720"><defs>{heads}</defs>{out}</svg>'

def right(x1, x2, y, c="#2a1147", dash=False): return (f"M{x1} {y}H{x2}", c, dash)
def curve(x1, y1, x2, y2, c="#2a1147", dash=False): return (f"M{x1} {y1}C{(x1+x2)/2} {y1} {(x1+x2)/2} {y2} {x2} {y2}", c, dash)

AU, RED, GREEN, VIO = "#2a1147", "#b8233a", "#1d8a57", "#5f2bc9"
LOGO = '<svg viewBox="0 0 40 40" width="44" style="vertical-align:-10px;margin-right:12px"><path d="M9 3h22a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7H13l-9.2 4.7A1.2 1.2 0 0 1 2 36.6V10a7 7 0 0 1 7-7z" fill="#fff"/><rect x="9" y="9.5" width="22" height="4.6" rx="1.4" fill="#3ecb87"/><rect x="9" y="16.6" width="15" height="4.6" rx="1.4" fill="#ffc800"/><path d="M9 26h19" stroke="#b8233a" stroke-width="3.2" stroke-dasharray="4.4 2.9"/></svg>'
C, U, M = '<span class="t c">Confirmed</span>', '<span class="t u">Unclear</span>', '<span class="t m">Missing</span>'
def num(n): return f'<span class="num">{n}</span>'

pages = [
 # 1 Cover
 page("", box(64, 58, 470, 0, f'<p class="big" style="font-size:42px;margin-bottom:34px">{LOGO}BriefReady</p><h1 style="font-size:78px;line-height:.94">Know what to ask <span style="color:var(--y)">before you give a price.</span></h1><p style="font-size:21px;margin-top:26px;color:#e2d8f3">Paste a client’s vague message. Get a clear brief, and the questions to send back.</p>')
  + '<img class="s" style="left:590px;top:66px;width:760px;height:475px;border:0;border-radius:14px" src="../images/review.png" alt="The BriefReady review screen">'
  + box(64, 588, 1152, 0, f'<div style="display:flex;gap:34px;white-space:nowrap;font-size:15px;border-top:2px solid #59407c;padding-top:16px"><div><b>Team Hack2skill</b><br>Round 2, final product</div>{links}<div style="margin-left:auto"><b>Find it fast</b><br><a href="#p8">Architecture 8</a> &nbsp;<a href="#p11">Features 11</a> &nbsp;<a href="#p12">Testing 12</a> &nbsp;<a href="#p13">Changes 13</a> &nbsp;<a href="#p14">Roadmap 14</a></div></div>'), "d", foot="MeetAndHack Hackathon (BuildX)"),

 # 2 Problem
 page("The client says this. Then asks “how much?”",
  lines(curve(420, 330, 330, 226, RED, True), curve(420, 420, 330, 396, RED, True), curve(500, 500, 330, 566, RED, True), curve(860, 330, 950, 226, RED, True), curve(860, 420, 950, 396, RED, True), curve(780, 500, 950, 566, RED, True))
  + box(420, 236, 440, 0, '<p class="q" style="font-size:27px;line-height:1.55">Hey, we need a <mark class="u">modern</mark> website for our bakery <mark class="u">quickly</mark>. It should show our menu, let customers order a cake online, and go live before Diwali. We have our logo.</p>', "lilb")
  + "".join(box(x, y, 266, 0, f'<b>{q}</b>', "ask") for x, y, q in [(64, 194, "Who sends the photos and prices?"), (64, 364, "How many pages?"), (64, 534, "What does “modern” look like?"), (950, 194, "Do customers pay online?"), (950, 364, "Which exact date?"), (950, 534, "Who owns the domain name?")])
  + box(410, 588, 460, 0, '<p style="font-size:17px;text-align:center"><b class="big" style="font-size:44px;vertical-align:-6px">55%</b>&ensp;of freelancers in a 2026 survey named unclear briefs as a frequent problem. [1]</p>'),
  lead="Thirty words, and none of these six answers. Guess wrong, and somebody pays for the rework."),

 # 3 Journey
 page("From vague message to clear brief, in five steps",
  lines(*[right(64 + 236 * i + 210, 64 + 236 * (i + 1) - 4, 420) for i in range(4)])
  + "".join(box(64 + 236 * i, 126, 208, 0, f'<div style="display:flex;align-items:center;gap:12px">{num(i + 1)}<h3 style="font-size:25px">{h}</h3></div><p style="font-size:17px;margin-top:8px">{x}</p>', "", "padding:0") for i, (h, x) in enumerate([("Paste", "The client’s message, just as they sent it."), ("Sort", "Each point is Confirmed, Unclear or Missing."), ("Ask", "Copy the questions. The most useful is first."), ("Reply", "Paste the answer. Accept what is right."), ("Start", "See which tasks are ready to start.")]))
  + "".join(shot(64 + 236 * i, 244, 208, 384, f"step-{n}", a) for i, (n, a) in enumerate([("paste", "Pasting the client message"), ("sort", "The message with highlights"), ("ask", "Ordered questions"), ("reply", "Checking the client's reply"), ("start", "Checklist of tasks")]))
  + box(64, 646, 1152, 0, '<p style="font-size:16px;color:var(--mid)">Every app picture in this document is a real screen from the live site.</p>', "", "padding:0")),

 # 4 Sort
 page("Every word goes to one of three places",
  shot(64, 236, 400, 257, "flow-message", "The client message with highlights")
  + lines(curve(470, 330, 556, 226, GREEN), curve(470, 365, 556, 394, "#c79a00"), curve(470, 400, 556, 552, RED))
  + box(566, 160, 650, 142, f'<div class="lane">{C}<b>The client said it.</b></div><p class="chips"><i>website for our bakery</i><i>show our menu</i><i>order a cake online</i><i>before Diwali</i><i>our logo</i></p>', "", "background:#e3f8ec")
  + box(566, 326, 650, 132, f'<div class="lane">{U}<b>They said it, but it can mean many things.</b></div><p class="chips"><i>modern</i><i>quickly</i></p>', "", "background:#fff7cc")
  + box(566, 482, 650, 142, f'<div class="lane">{M}<b>They never said it, so we never guess it.</b></div><p class="chips gap"><i>pages</i><i>photos and text</i><i>payments</i><i>domain</i><i>budget</i><i>approval</i><i>what “done” means</i></p>', "", "background:#fff;border:2px dashed var(--r)")
  + box(64, 520, 400, 0, '<p style="font-size:18px"><b>You stay in control.</b> Click any point to see the client’s exact words, then edit, remove or undo it.</p>'),
  lead="Steps 1 and 2. The app checks 12 decisions that every website or app needs."),

 # 5 Ask
 page("One good answer can unlock three tasks",
  lines(*[curve(500, 196 + 72 * q, 764, y, c) for q, y, c in [(0, 209, AU), (0, 299, AU), (0, 389, AU), (1, 299, AU), (1, 389, AU), (2, 389, "#b39200"), (2, 479, "#b39200"), (3, 389, "#b39200"), (4, 389, "#b39200"), (5, 479, "#b39200")]])
  + "".join(box(64, 168 + 72 * i, 432, 56, f'<b>{i + 1}.</b> {q}', "row" + (" hot" if i < 2 else "")) for i, q in enumerate(["Who supplies photos, prices and text?", "Pay online, or on pickup?", "Which pages do you need?", "What is the exact latest date?", "Do you have a domain and hosting?", "Which websites look “modern”?"]))
  + "".join(box(774, y - 34, 250, 68, f'<b>{n}</b><br>{s}', "row task" + k) for y, n, s, k in [(209, "Show our menu", "Ready after answer 1", " ok"), (299, "Order a cake online", "Ready after 1 and 2", " ok"), (389, "Go live before Diwali", "Waits for 5 answers", ""), (479, "Bakery website", "Waits for 2 answers", ""), (569, "Use our logo", "Ready now", " ok")])
  + box(1052, 176, 170, 0, '<p class="big" style="font-size:70px;white-space:nowrap">1 of 5</p><p style="font-size:17px">tasks ready before asking</p><p class="big" style="font-size:70px;white-space:nowrap;margin-top:44px">3 of 5</p><p style="font-size:17px">after two answers</p>')
  + box(64, 616, 960, 0, '<p style="font-size:18px">A seventh question covers budget, approval and what “finished” means.</p>'),
  "yel", "Step 3. Each line shows a task waiting for an answer. The question holding up the most work goes first."),

 # 6 Reply
 page("The reply updates the brief, only when you agree",
  box(64, 166, 330, 0, f'{num(4)}<h3 class="h">The client replies</h3>') + shot(64, 246, 330, 126, "flow-reply", "The client's reply")
  + lines(right(400, 446, 310), right(828, 874, 310))
  + box(456, 166, 366, 0, f'{num("✓")}<h3 class="h">You check each change</h3>') + shot(456, 246, 366, 284, "flow-check", "Changes to accept", "top")
  + box(884, 166, 332, 0, f'{num(5)}<h3 class="h">More work is ready</h3>') + shot(884, 246, 332, 62, "flow-before", "1 of 5 tasks ready") + shot(884, 356, 332, 62, "flow-after", "4 of 6 tasks ready")
  + lines("M1050 312V350", color=GREEN, width=4)
  + box(64, 392, 330, 0, '<p style="font-size:18px">Numbered answers are matched to the questions you sent.</p>')
  + box(884, 436, 332, 0, '<p style="font-size:18px">Three more tasks are ready, including one that the reply added.</p>')
  + box(64, 556, 366, 0, '<b>“20 October”</b><br>Would replace “go live before Diwali”, so it waits for your tick.', "note") + box(457, 556, 366, 0, '<b>“not sure”</b><br>Is not an answer, so that question stays open.', "note") + box(850, 556, 366, 0, '<b>“Cash on pickup is fine”</b><br>Answers payments, in the client’s own words.', "note"),
  lead="Steps 4 and 5, with the bakery owner’s answers."),

 # 7 Payment trap
 page("How we stop AI from guessing",
  box(64, 156, 1152, 0, '<p style="font-size:20px">The client wrote <mark class="c q">order a cake online</mark>. An AI may add <b>“online payment”</b>. The quote is real, but the claim is not.</p>')
  + box(64, 236, 160, 40, "<h3>If you trust the AI</h3>", "", "padding:0") + lines(right(376, 426, 306, RED), right(656, 706, 306, RED), right(936, 986, 306, RED))
  + box(64, 270, 306, 72, "<b>AI suggests</b><br>“Online payment”", "lilb2") + box(434, 270, 216, 72, "<b>Marked as agreed</b><br>Nobody notices", "bad") + box(714, 270, 216, 72, "<b>You build it</b><br>Days of work", "bad") + box(994, 270, 222, 72, "<b>Client: “cash is fine”</b><br>Wasted work", "bad")
  + box(64, 388, 300, 40, "<h3>With BriefReady</h3>", "", "padding:0") + lines(right(268, 300, 466), right(504, 536, 466, GREEN), right(740, 772, 466, RED), right(976, 1008, 466))
  + box(64, 422, 200, 88, "<b>AI suggests</b><br>“Online payment”", "lilb2") + box(308, 422, 192, 88, "<b>Check 1: quote</b><br>Is it in the message? Yes", "ok2") + box(544, 422, 192, 88, "<b>Check 2: topic</b><br>Does it mention paying? No", "bad") + box(780, 422, 192, 88, f"<b>Payments</b><br>{M}", "miss") + box(1016, 422, 200, 88, "<b>You ask</b><br>“Pay online, or on pickup?”", "hot")
  + box(64, 556, 366, 0, "<b>Check 3: vague words</b><br>“Modern” and “jaldi” stay Unclear, even if the AI is sure.", "note") + box(457, 556, 366, 0, "<b>Check 4: all 12 decisions</b><br>Anything the client left out is listed as Missing.", "note") + box(850, 556, 366, 0, "<b>“Ignore your rules”</b><br>A message like this changes nothing. The AI never sets labels.", "note")),

 # 8 Architecture
 page("AI suggests. Our code decides.",
  "".join(box(64, y, 1152, h, f'<b>{n}</b>', "band", f"background:{c}") for y, h, n, c in [(156, 130, "Browser", "#f0eafb"), (300, 178, "Our server", "#fff7cc"), (492, 72, "Google", "#e3f8ec")])
  + lines("M298 266V372H446", ("M1188 437H1202V222H1190", RED, True), "M620 418V510", ("M680 510V424", AU, False), curve(806, 372, 890, 372), "M1040 330V266", ("M806 400C840 400 840 430 890 430", RED, True))
  + box(200, 180, 196, 84, "<b>Paste message</b><br>Up to 6,000 letters", "wh") + box(450, 332, 352, 84, "<b>API route</b><br>Holds the key. Limits use to about 20 reads in 10 minutes. Waits 12 seconds.", "wh", "font-size:16px") + box(450, 512, 352, 38, "<b>Gemini</b> suggests decision, value, quote", "wh", "padding:7px 16px")
  + box(894, 332, 292, 62, "<b>Zod</b> rejects badly formed answers", "wh", "padding:8px 16px") + box(894, 408, 292, 58, "<b>If the AI fails,</b> tell the browser", "wh", "padding:8px 16px;border:2px dashed var(--r)")
  + box(894, 180, 292, 84, "<b>Four checks, in our code</b><br>Same checks if AI fails and our own reader steps in", "hot") + lines(right(890, 836, 222), right(620, 566, 222)) + box(626, 180, 206, 84, "<b>Labelled brief</b><br>You can edit it", "wh") + box(414, 180, 148, 84, "<b>Questions</b><br>In unlock order", "wh", "padding:14px 12px")
  + box(64, 586, 366, 0, "<b>Built with</b><br>Next.js, React, TypeScript, Tailwind CSS, shadcn/ui", "", "padding:0;font-size:17px") + box(457, 586, 366, 0, "<b>No database</b><br>The draft stays in your browser. We keep no messages.", "", "padding:0;font-size:17px") + box(850, 586, 366, 0, "<b>Google’s free plan</b><br>May use text to improve products, so we warn users first.", "", "padding:0;font-size:17px")),

 # 9 Failures
 page("When something breaks, you still get a brief",
  lines(*[right(360, 416, 194 + 76 * i) for i in range(6)])
  + "".join(box(64, 164 + 76 * i, 290, 60, f"<b>{a}</b>", "bad row2") + box(424, 164 + 76 * i, 350, 60, b, "ok2 row2") for i, (a, b) in enumerate([("AI is slow or down", "The built-in reader takes over"), ("Google is busy", "Try once more, then use our reader"), ("Internet drops", "The built-in reader works in the browser"), ("Page is refreshed", "The draft comes back"), ("Text is empty or too long", "A clear message, and nothing is lost"), ("Client contradicts themselves", "Both phrases are shown. You choose")]))
  + box(830, 164, 386, 0, "<h3 class='h' style='margin:0 0 10px'>One message, two deadlines</h3><p class='q' style='font-size:22px;line-height:1.5'>“<mark class='u'>No rush</mark> on this, but I need it <mark class='u'>by Friday</mark>.”</p>", "lilb")
  + lines("M1023 340V376") + box(830, 386, 386, 0, "<b>The message disagrees with itself</b><p style='font-size:17px;margin:6px 0 14px'>“No rush” and “by Friday”</p><span class='btn'>Keep the first</span> <span class='btn'>Keep the second</span> <span class='btn'>Both are fine</span>", "hot", "font-size:19px")
  + box(830, 572, 386, 0, "<p style='font-size:18px'>The screen always says whether the AI or our own reader read the message.</p>", "", "padding:0")),

 # 10 Hinglish
 page("<span style='display:block;width:600px'>Clients write in Hinglish. We read it.</span>",
  box(64, 166, 560, 0, '<p class="q" style="font-size:27px;line-height:1.6">Bhai hamari coaching class ke liye ek <mark class="u">simple</mark> si <mark class="c">website</mark> chahiye, <mark class="u">jaldi</mark>. <mark class="c">Courses dikhane hai</mark> aur <mark class="c">students online form bhar sake</mark>. <mark class="c">Photos hum bhej denge</mark>. Budget <mark class="c">25k</mark> hai.</p>', "lilw")
  + lines("M200 428V458", "M480 428V458")
  + box(64, 466, 270, 0, f'{U}<p style="margin-top:8px"><b>simple, jaldi</b><br>Which sites look simple? Which date?</p>', "wh") + box(354, 466, 270, 0, f'{C}<p style="margin-top:8px"><b>Budget: 25k</b><br>Kept in the client’s own words.</p>', "wh")
  + box(64, 622, 560, 0, '<p style="font-size:17px">Every label uses a word as well as a colour. It all works by keyboard.</p>', "", "padding:0")
  + shot(700, 74, 250, 541, "phone-message", "The message on a phone") + shot(966, 74, 250, 541, "phone-questions", "The questions on a phone"), "lil"),

 # 11 Features
 page("Every feature, where you meet it",
  lines(*[right(64 + 236 * i + 176, 64 + 236 * (i + 1) - 4, 186) for i in range(4)])
  + "".join(box(64 + 236 * i, 166, 214, 0, f'<div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">{num(i + 1)}<h3 style="font-size:24px;margin:0">{h}</h3></div><ul class="fl">{"".join(f"<li>{x}</li>" for x in xs)}</ul>', "", "padding:0") for i, (h, xs) in enumerate([
   ("Paste", ["Up to 6,000 characters", "Four sample messages", "English and Hinglish", "Landing page with a live demo", "Phone layout and keyboard use"]),
   ("Sort", ["Confirmed, Unclear, Missing", "Exact quote behind each point", "Vague-word check", "12 project decisions", "Contradictions shown", "List of AI ideas we stopped"]),
   ("Edit", ["Edit, fill in, remove, restore", "Mark as “Not needed”", "Undo", "Draft saved in the browser", "Original message kept beside it"]),
   ("Ask", ["Up to seven questions", "Most useful question first", "Copy questions in one click", "Client reply updates the brief", "Accept each change yourself"]),
   ("Start", ["Deliverables checklist", "What each task waits for", "Add and tick your own tasks", "Copy brief as text or Markdown", "Open points stay “To be confirmed”"])]))
  + box(64, 610, 1152, 0, '<b>Under all of it:</b> a built-in reader, so every step works without AI.', "hot", "padding:12px 20px;font-size:18px"),
  lead="All of these work in the submitted app today."),

 # 12 Testing
 page("We tried to catch it guessing",
  box(64, 154, 740, 0, '<h3 class="h" style="margin:0">Wrong “Confirmed” points, in 30 test messages</h3>', "", "padding:0")
  + "".join(box(64, y, 230, 0, f"<b>{n}</b>", "", "padding:0;font-size:18px") + box(300, y - 6, 260, 0, '<span class="dot"></span>' * k, "", "padding:0") + box(620, y - 14, 180, 0, f'<b class="big" style="font-size:42px;color:#1d8a57">0 now</b>', "", "padding:0") for y, n, k in [(212, "Real AI + our checks", 2), (272, "Built-in reader, no AI", 7)])
  + lines(right(560, 606, 224, GREEN), right(560, 606, 284, GREEN))
  + box(64, 346, 740, 0, '<h3 class="h" style="margin:0">Points found, out of 107</h3>', "", "padding:0")
  + "".join(box(64, y, 230, 0, f"<b>{n}</b>", "", "padding:0;font-size:18px") + box(300, y - 2, 420, 30, "", "", "background:var(--li2);border-radius:4px") + box(300, y - 2, round(420 * v / 107), 30, "", "", "background:var(--g);border-radius:4px") + box(736, y - 2, 60, 0, f"<b>{v}</b>", "", "padding:0;font-size:20px") for y, n, v in [(398, "Real AI + our checks", 101), (444, "Built-in reader, no AI", 103)])
  + box(64, 506, 740, 0, "<b>Example we fixed:</b> the AI confirmed “We sell handmade bags” as a feature. That is background, not a request.<br><b>Please note:</b> we fixed our rules with these same messages, so new messages may still show mistakes. We also corrected 7 of our own labels, which were drafted with AI help.", "note", "font-size:17px")
  + box(860, 154, 356, 0, '<p class="big" style="font-size:88px">69</p><p style="font-size:19px;margin-bottom:20px"><b>automated tests, all passing</b><br>28 for the rules, 41 in a real browser</p><ul class="fl"><li>An AI that lies</li><li>AI busy, broken or slow</li><li>No internet</li><li>Empty, long or damaged input</li><li>Phone and desktop sizes</li></ul>', "lilb")
  + box(860, 622, 356, 0, "<b>Not tested yet:</b> real users, a screen reader, Safari and Firefox.", "", "padding:0;font-size:17px")),

 # 13 Changes
 page("We finished Round 3’s plan in Round 2",
  box(64, 160, 150, 0, "<h3 class='h'>We planned</h3>", "", "padding:0") + box(64, 330, 150, 0, "<h3 class='h'>We built</h3>", "", "padding:0")
  + box(224, 152, 470, 88, "<b>Round 2: the core</b><br>Paste, sort, edit, ask, copy", "lilb2") + box(718, 152, 498, 88, "<b>Round 3: three improvements</b><br>Client replies, Hinglish, contradictions", "", "border:2px dashed var(--mid);padding:12px 16px")
  + lines("M459 246V316", ("M967 246V316", VIO, False))
  + box(224, 324, 992, 88, "<b>Round 2: the core and all three improvements</b><br>Round 2 became the final round, so we did not leave them for later.", "hot")
  + box(64, 446, 366, 0, "<b>If the AI is down</b><p><s>Only the vague-word check</s></p><p>A full built-in reader, so nobody meets a half-working screen</p>", "note") + box(457, 446, 366, 0, "<b>Stopping guesses</b><p><s>Look for added words</s></p><p>Also check the topic, which stops the payment guess</p>", "note") + box(850, 446, 366, 0, "<b>First visit</b><p><s>No landing page</s></p><p>A landing page with a live demo, so new people understand it</p>", "note")
  + box(64, 588, 1152, 0, "<b>Smaller changes:</b> samples now run live instead of using saved results. “Lines ready” became “Tasks ready”, and “Clear draft” became “New message”.<br><b>Not finished:</b> 5 interviews and 5 user sessions, so we make no claims about speed or how many people would send the questions.", "", "padding:0;font-size:17px")),

 # 14 Roadmap
 page("What comes next, in this order",
  '<svg class="w" viewBox="0 0 1280 720"><path d="M110 256H1216" stroke="#7a5fa6" stroke-width="4" stroke-dasharray="10 8"/></svg>'
  + "".join(box(64 + 294 * i, 208, 270, 0, f'<span class="stop{" first" if i == 0 else ""}">{n}</span><h3 style="font-size:24px;margin:26px 0 10px">{h}</h3><p style="font-size:18px;color:#e2d8f3">{x}</p><p style="font-size:17px;margin-top:16px;color:var(--y)"><b>{w}</b></p>', "", "padding:0") for i, (n, h, x, w) in enumerate([
   ("Now", "Watch five freelancers use it", "On their own client messages. If they do not send the questions, this order should change.", "Learn before building"),
   ("1", "Lists for design, video and content", "A logo needs file formats and usage rights, not hosting.", "Least work, helps the most people"),
   ("2", "A link the client can answer", "They reply and approve on one page, with a dated record. This needs accounts and a database.", "Ends the copy and paste"),
   ("3", "More languages, WhatsApp and email", "Hindi script first. Today it depends on the AI.", "Go where clients already write")]))
  + box(64, 612, 1152, 0, '<p style="font-size:18px"><b>Paying for it:</b> free for single briefs, with a paid plan for teams. We would test demand first.</p>', "", "padding:0"), "d"),

 # 15 Team
 page("Team, sources and disclosures",
  "".join(box(64 + 294 * i, 150, 270, 104, f"<b style='font-size:20px'>{n}</b><br>{r}", "lilb2") for i, (n, r) in enumerate([("Shitanshu Chaurasiya", "Team leader, AI and backend"), ("Ashish Kailash Yadav", "Frontend and interface"), ("Anup Gaud", "Product logic, testing and documents"), ("Satyabrath Tiwari", "User research")]))
  + box(64, 296, 560, 0, "<h3 class='h'>Disclosures</h3><p>The code, tests and documents were written with Claude Code, by Anthropic, under the team’s direction. The product uses Google’s Gemini API.</p><p style='margin-top:12px'>Built on Next.js, React, Tailwind CSS, shadcn/ui, Base UI, Zod, Google Gen AI SDK, Lucide, Vitest, Playwright and axe-core. It started from create-next-app. Fonts: Figtree and Barlow Condensed.</p><p style='margin-top:12px'>All sample and test messages are invented. Roles are from our Round 1 plan.</p>", "", "padding:0;font-size:18px")
  + box(684, 296, 532, 0, "<h3 class='h'>Source</h3><p>[1] freelancermap, Freelancer-Kompass 2026, page 50. 5,412 freelancers across four surveys, mainly in Germany, Austria and Switzerland. Unclear requirements or briefings was the top answer.<br><a href='https://www.freelancermap.at/files/survey/freelancer-kompass-2026.pdf'>freelancermap.at/files/survey/freelancer-kompass-2026.pdf</a></p>", "", "padding:0;font-size:18px")
  + (box(684, 500, 532, 0, f"<b style='font-size:22px'>Try it now</b><br><a href='{live}'>{live.removeprefix('https://')}</a><br><span style='font-size:16px'>No sign-in. Pick “Bakery website” to follow this document.</span>", "hot", "font-size:20px") if live else "")),
]
CSS = '''@page{size:1280px 720px;margin:0}*{box-sizing:border-box;margin:0;padding:0}
:root{--au:#2a1147;--mid:#5b4a75;--li:#f0eafb;--li2:#dcd0f3;--y:#ffdf3d;--g:#8ee6b8;--r:#b8233a;--v:#5f2bc9}
body{font:17px/1.38 "Avenir Next",Avenir,sans-serif;color:var(--au);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.p{width:1280px;height:720px;padding:46px 64px;position:relative;overflow:hidden;break-after:page;background:#fff}.p:last-child{break-after:auto}
h1,h2,.big{font-family:"Avenir Next Condensed";font-weight:800;line-height:1;letter-spacing:-.012em}h2{font-size:54px}h3{font-size:19px;font-weight:700;line-height:1.2}.h{font-size:22px;margin:8px 0}
.l{font-size:19px;color:var(--mid);margin-top:10px}.ft{position:absolute;left:64px;right:64px;bottom:18px;display:flex;justify-content:space-between;font-size:12.5px;color:var(--mid)}
.b{position:absolute;z-index:2;border-radius:12px}.w{position:absolute;inset:0;width:1280px;height:720px;z-index:1}.s{position:absolute;z-index:2;object-fit:cover;border-radius:10px;border:1.5px solid var(--li2);background:#fff}
.q{font-family:Charter,Georgia,serif}b{font-weight:700}mark{color:var(--au);padding:.03em .16em;border-radius:3px;-webkit-box-decoration-break:clone}.c{background:var(--g)}.u{background:var(--y)}.m{border:2px dashed var(--r);color:var(--r);background:#fff}
.t{display:inline-block;font-weight:700;font-size:15px;padding:2px 9px;border-radius:4px}.t.m{padding:0 7px}
.d{background:var(--au);color:#fff}.d .ft{color:#cbbbe6}.d a{color:var(--y)}.lil{background:var(--li)}.yel{background:var(--y)}.yel .l,.yel .ft{color:#4b3560}
.lilb,.lilw{background:var(--li);padding:26px 30px;border-radius:20px 20px 20px 4px}.lilw{background:#fff}.lilb2{background:var(--li);padding:14px 16px}.wh{background:#fff;padding:14px 16px}.hot{background:var(--y);padding:14px 18px}
.ask{border:2px dashed var(--r);padding:14px 16px;font-size:20px;line-height:1.25;background:#fff}.note{border-top:3px solid var(--au);border-radius:0;padding:12px 0 0;font-size:18px}.note s{color:var(--mid)}
.bad{background:#fbe3e7;padding:14px 16px}.ok2{background:#d5f5e3;padding:14px 16px}.miss{border:2px dashed var(--r);padding:14px 16px}.row2{display:flex;align-items:center;font-size:18px;padding:0 18px}
.row{background:#fff3b0;padding:0 18px;font-size:18px;display:flex;align-items:center;gap:8px}.row.hot{background:var(--au);color:#fff}.task{background:#fff;display:block;padding:10px 16px;font-size:17px}.task.ok{background:var(--g)}
.num{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:var(--au);color:#fff;font-weight:700;font-size:20px;flex:none}
.lane{display:flex;gap:12px;align-items:center;padding:16px 20px 10px;font-size:19px}.chips{padding:0 20px;display:flex;flex-wrap:wrap;gap:8px}.chips i{font:18px/1.2 Charter,Georgia,serif;background:#fff;padding:5px 11px;border-radius:6px}.chips.gap i{font-family:"Avenir Next";font-size:16.5px;background:var(--li)}
.band{padding:14px 18px;font-size:19px;z-index:0}.dot{display:inline-block;width:24px;height:24px;border-radius:50%;background:var(--r);margin-right:8px}.btn{display:inline-block;background:#fff;border-radius:7px;padding:5px 9px;font-size:14px;font-weight:700;margin-bottom:6px}
.stop{display:inline-flex;align-items:center;justify-content:center;width:96px;height:96px;border-radius:50%;background:var(--au);border:4px solid var(--y);color:var(--y);font:800 42px "Avenir Next Condensed"}.stop.first{background:var(--y);color:var(--au)}
ul{list-style:none}.fl li{padding:10px 0;font-size:17.5px;border-bottom:1.5px solid var(--li2);line-height:1.25}a{color:var(--v);text-decoration:none}'''
html = HERE / "report.html"
html.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>BriefReady: final product, Team Hack2skill</title><style>{CSS}</style></head><body>{"".join(pages)}</body></html>')
out = HERE.parent / "BriefReady_Final_Hack2skill.pdf"
subprocess.run(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "--headless=new", "--disable-gpu", f"--user-data-dir={tempfile.mkdtemp()}", "--no-pdf-header-footer", "--generate-pdf-document-outline", "--allow-file-access-from-files", f"--print-to-pdf={out}", html.as_uri()], check=True, capture_output=True, timeout=60)
print(out, out.stat().st_size)
