import time
from phone import Phone

p = Phone('com.oopsgames.snaccoon')
p.launch()
p.wait('PLAY')
time.sleep(20)
p.shot('1-home')
p.clock(50)
p.record()
p.start()
p.rest(0.5)
p.press('PLAY')
for n, side in enumerate((0.3, 0.68, 0.42)):
    p.wait('NIGHT.*', 1800)
    p.rest(0.4)
    p.mark(f'aim {n + 1}')
    p.move([(0, p.w * 0.5, p.h * 0.5), (0.4, p.w * (1 - side), p.h * 0.55), (1, p.w * side, p.h * 0.55), (1.15, p.w * side, p.h * 0.55)])
    if n == 1:
        p.rest(1.5)
        p.shot('2-drop')
    p.wait('(PICK A POWER|PLAY AGAIN)', 1800)
    p.mark('cards or the end')
    p.rest(1)
    p.shot(f'3-cards-{n + 1}')
    if n == 2 or p.find('PLAY AGAIN'):
        break
    p.tap(p.w * 0.5, p.h * 0.5)
    p.rest(0.3)
p.shot('4-end')
p.stop()
