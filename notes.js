// Speaker notes, one entry per slide, shown in the presenter view (press P).
// The slides stay short on purpose: the story lives here. Rewrite in your own words.
// Separate paragraphs with a blank line; "(Click)" marks a reveal.
window.SPEECH_NOTES = [
  // 01 · Cover
  `Hi everyone, I'm Brahim: UX Design Lead at Obytes and Design Engineer at Tally.

Tonight is about UX design in the age of AI. And I'll warn you: I'm going to start with the scary part.`,

  // 02 · The hook
  `Let's just say it out loud. AI is replacing UX design.

(Click) At least UX design as we knew it.

And honestly? It already did. The way we worked five years ago is gone.`,

  // 03 · The field is shifting
  `And this isn't just a feeling. The numbers show it.

Demand for designers isn't gone, it's changing. Look at entry level: only 25% are hiring more juniors, while 56% want more senior people. If you're starting out, it's hard right now. The tasks juniors used to learn on are exactly the ones AI does first.

Skills: 73% of hiring managers want designers fluent in AI tools.

Code: 76% of designers have already used an AI coding tool like Claude Code or Cursor. Half have shipped AI-generated code to production, yet only 20% call themselves design engineers (AI in Design Report 2026). Designers are moving to code whatever their title says.

And 44% spend more than half their build time on AI-generated code (UX Tools, State of Prototyping, Spring 2026).`,

  // 04 · So what do we do
  `So what do we do with that? Nobody really knows the full answer yet. But here's what I know.

Use it the right way.
Expand what we do: our knowledge, our skills, our scope.
Grow with it.

What we can't do is sit there and cry about it. And the good news: this is mostly a positive story.`,

  // 05 · UX before
  `Let's look at how UX design used to work. Almost all of it was manual.

Writing test scenarios and scripts from scratch.
Finding people to test with: screeners, emails, scheduling, chasing no-shows.
Summarizing every interview: re-watching recordings, transcribing, tagging notes.
Hunting for data: analytics, support tickets, surveys, spread across tools.
And then making sense of it all: sticky notes on a wall for days.
Exploring layouts: pushing rectangles around, one option at a time.
Building a design system and maintaining it: every token, every component, by hand, then keeping Figma and code in sync, forever.

These photos are our own whiteboards. Click one to enlarge.`,

  // 06 · UX amplified
  `Now look at the same list with AI next to you.

All the manual, boring work? AI takes it. It drafts the test scenarios, finds and screens testers, summarizes every session, pulls the data together and finds the themes. It explores layout options, and it builds and maintains the design system.

But AI doesn't decide. The designer guides it, reviews what it gives back, and has the last say on everything.

AI does the heavy lifting. We do the thinking.`,

  // 07 · Our design environment
  `This is how we actually work now. The designer works directly inside the project, in code, in GitHub.

In the middle: our repo. Design is its own app, apps/design. That's where all the tokens, components and layouts live. It's the source of truth.

Web, desktop and mobile all read from it. Change a token in the design app, and every product follows.

On the left, the main way we work: Claude Code. We generate prototypes in code, with our real tokens and components, and we ship them as pull requests, like any engineer.

On the right, Figma is still there, as a second way to keep control. Every token, component and layout change is mirrored into Figma through the Figma MCP. So we can always go back to Figma to explore or fix things, and sync it back.

Code is the main material. Figma is the mirror.`,

  // 08 · The limit is gone
  `And this is the part I love. What does this setup actually give us?

(Click) Faster work. Ideas become working prototypes in hours, not sprints.

(Click) No more "it's too hard to build." If you can describe it, you can build it.

(Click) Better quality control. The designer ships the real thing, so what users get is what we designed. No more lost-in-handoff details.

(Click) And designers stay in their comfort zone. Every change is mirrored in Figma, so you can always go back there to explore, tweak and fix.`,

  // 09 · Takeaway
  `So what's the takeaway?

The most important thing about UX was never the wireframes or the deliverables. It was solving problems. And AI makes solving problems easier. That was the goal from the beginning.

So yes, the old way of doing UX is gone. But it's the best time to be a designer. It has never been more fun.`,

  // 10 · Thank you
  `Thank you. Questions?`,
];
