# Stage 1 review · relay and contactor

The same 24 V bench runs through these lessons. Each image is a screenshot of a working card. The cutaways exaggerate travel and simplify the mechanisms so the gaps stay visible. Terminal locations vary across products.

## Relay · lesson 6

Open `/lesson/s1.bench.6?card=1` for the moving section. Then open card 3, select **Across Start**, press S1 and release it. Follow the green path through 13–14 while both buttons are released.

![Relay with coil, armature and bridge](relay-section.png)
![Holding with Start released](relay-hold.png)
![Pressing Stop cuts the supply to the coil](relay-stop.png)

## Contactor · lesson 8

Open `/lesson/s1.bench.8?card=1`. The cutaway shows the three main bridges and the small side contact moving together. Card 3 uses three separate 24 V lamps to show what each pole does. The fourth lamp on the right can follow either the command or the auxiliary contact.

![Contactor and moving carrier](contactor-section.png)
![Normal pickup with all lamps lit](contactor-lit.png)

Press S1 and choose **Block carrier**. Keep the same fault and change only the connection for the fourth lamp. Compare the coil indicator with the orange tab on the side.

![The command lamp lights even with the carrier blocked](contactor-command.png)
![With the same blockage the feedback lamp stays dark](contactor-feedback.png)

## Earlier equipment

[Mounted button, cutaway, multimeter and powered circuits](../stage1-pilot/README.md) · [Selector and lamp](selector.png) · [Supply and terminal strip](strip.png) · [Mushroom stop](mushroom.png)

The mushroom exercise is a lamp simulation. It illustrates the [distinction between release and restart described by Pilz](https://www.pilz.com/en-US/support/faq/standards/articles/180045). It omits machinery safety functions and is unsuitable as a safety circuit design.
