# python3 tools/store-fixtures/make-sleep-pptx.py <slide pngs...>: sleep-deck.pptx, the PDF's slides as pictures with speaker notes
import sys, os
from pptx import Presentation
from pptx.util import Emu
NOTES = ["Hi everyone. Tonight you'll sleep about eight hours, and your brain will spend that time working on today.",
  "A night runs in cycles of about 90 minutes: light sleep, deep sleep, then REM. Point at the bars.",
  "Deep sleep replays what you learned and files it away. REM links it to what you already know. Give the all-nighter example.",
  "So: review a little each day, sleep after learning something new, and quiz yourself in the morning.",
  "Thank Jordan, Priya and Sam. Ask for questions."]
p = Presentation(); p.slide_width, p.slide_height = Emu(12192000), Emu(6858000)
for img, n in zip(sys.argv[1:], NOTES):
    s = p.slides.add_slide(p.slide_layouts[6]); s.shapes.add_picture(img, 0, 0, p.slide_width, p.slide_height)
    s.notes_slide.notes_text_frame.text = n
p.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sleep-deck.pptx"))
