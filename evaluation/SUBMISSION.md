# Andaaz Se

**Dadi’s recipe, with the moment to look for**

“Thoda doodh daalo.” Add a little milk. It’s your first winter making gajar ka halwa on your own. Your grandmother’s words are clear. What you need to see is how the carrots look just before she pours.

Andaaz Se pairs the cook’s words with the action and a frame from just before it. In our illustrated example, the words start at 0.1 seconds. The milk comes in at 0.6 seconds. Tap **Before the action** and the player pauses at 0.5 seconds, with the carrots still visible across the pan. “A little” stays unspecified. Guided cooking puts one step at a time on your phone.

## Where AWS fits

Our Evidence Alignment Engine matches speech and actions by ingredient, intent and timing. When two carrot additions fit the same instruction, the local worker invokes the AWS open-source Strands Agents SDK. A bounded tool inspects extra evidence. The validator requires evidence supporting one candidate and ruling out the others. When both remain plausible, the player leaves the words unlinked and lets you check either moment.

## What we verified

The demo runs on a synthetic animation with authored observations and scripted model responses. In a separate regression case, distinguishing evidence moved the link count from three of four to four of four. The second carrot instruction was still wrong. The deliberately truncated baseline tests failure handling. Real-video accuracy remains unmeasured. Our tests used mocks for Amazon S3, Transcribe and Bedrock.

Codex assisted with engineering, testing, documentation and the video. The narration uses Piper. [Source and setup](https://github.com/Dewolf1/andaaz-se) · [Credits](https://github.com/Dewolf1/andaaz-se/blob/main/docs/CREDITS.md)
