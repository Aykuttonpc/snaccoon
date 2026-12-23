import time
from phone import Phone

p = Phone('com.oopsgames.snaccoon')
p.launch()
p.wait('PLAY')
time.sleep(20)
p.shot('1-home')
p.record()
time.sleep(1)
p.press('PLAY')
for n, side in enumerate((0.3, 0.68, 0.42)):
    p.wait('NIGHT.*')
    time.sleep(0.8)
    p.mark(f'aim {n + 1}')
    p.move([(0, p.w * 0.5, p.h * 0.5), (0.5, p.w * (1 - side), p.h * 0.55), (1.2, p.w * side, p.h * 0.55), (1.4, p.w * side, p.h * 0.55)])
    if n == 1:
        time.sleep(1.5)
        p.shot('2-drop')
    if n == 2:
        break
    p.wait('PICK A POWER')
    p.mark('cards')
    time.sleep(1.1)
    if n == 0:
        p.shot('3-cards')
    p.tap(p.w * 0.5, p.h * 0.5)
    time.sleep(0.5)
p.wait('(PICK A POWER|PLAY AGAIN)')
p.mark('end')
time.sleep(1.5)
p.shot('4-end')
p.stop()
