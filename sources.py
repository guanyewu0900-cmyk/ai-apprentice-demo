BANK = [("Newton's third law",
  ['action and reaction', 'Newton’s third law'],
  'Bao & Fritchman · Phys. Rev. Phys. Educ. Res. (2021)',
  'https://doi.org/10.1103/PhysRevPhysEducRes.17.020116',
  ('The truck is heavier, so I think it pushes harder on the car.',
   'A truck and a small car collide head-on. At the same instant, which pushes harder, or are the forces '
   'equal?',
   'The forces have equal magnitudes and opposite directions and act on different vehicles. With '
   'negligible other horizontal forces the lighter car has the larger acceleration.')),
 ('Current in series circuits',
  ['series circuits', 'electric current'],
  'Institute of Physics · IOPSpark',
  'https://spark.iop.org/some-students-have-differing-ideas-about-what-happening-wires-electric-circuit-when-it-working',
  ('The bulb uses up some current to glow, so less comes out.',
   'Two ammeters are placed in series, one on either side of a lamp in a simple battery circuit. Which '
   'reads more in steady state?',
   'Current is the same throughout a steady series circuit. The lamp transfers energy without using up '
   'charge.')),
 ('Temperature and heat transfer',
  ['thermal conduction', 'heat transfer'],
  'Institute of Physics · IOPSpark',
  'https://spark.iop.org/collections/energy-stored-thermally',
  ('The metal feels colder, so it must be at a lower temperature.',
   'Metal and plastic blocks have reached thermal equilibrium with the same room. Why do they feel '
   'different?',
   'The blocks have the same temperature. When the room is cooler than skin, metal generally draws energy '
   'away from the hand faster.')),
 ('Buoyancy',
  ['floating and sinking'],
  'Physics Education · Predict–observe–explain (2013)',
  'https://doi.org/10.1088/0031-9120/48/1/28',
  ('Heavy things sink and light things float.',
   'A large steel ship floats while a small solid steel ball sinks. Does mass alone determine whether '
   'something floats?',
   'The hollow hull can displace enough water for buoyancy to balance its weight. The fully submerged '
   'steel ball cannot.')),
 ('Free fall',
  ['freefall'],
  'Journal of Physics: Conference Series (2019)',
  'https://doi.org/10.1088/1742-6596/1185/1/012047',
  ('Gravity pulls harder on the heavier ball, so it lands first.',
   'Two balls of different masses are released from rest at the same height in a vacuum. Which lands '
   'first?',
   'In the same uniform gravitational field the acceleration is g for both, so they land together.')),
 ('Light and vision',
  ['vision'],
  'Institute of Physics · IOPSpark',
  'https://spark.iop.org/many-students-do-not-recognise-light-entity-between-source-and-effect-it-produces',
  ('I thought my eyes sent out light to see the book.',
   'Can you see a plain book in a completely dark room just by opening your eyes wider?',
   'Seeing the unlit book requires light to reach it and be reflected into the eye.'))]

def local(topic, en=True):
    for name, aliases, title, url, item in BANK:
        if topic.strip().casefold() in [x.casefold() for x in [name,*aliases]]:
            idea,question,correct=item
            return dict(idea=idea,question=question,correct=correct,
                        source=dict(title=title,url=url,kind="library"))
