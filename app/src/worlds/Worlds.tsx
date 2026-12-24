import {FutureEarthExplorer} from './future-earth/FutureEarthExplorer';
import {useDesk} from '../game/new-menu/side';
import {SectionNav} from '../theme/SectionNav';
import {useExplorationMark} from '../game/journey-marks';
import {useNavigate,Link,useLocation} from 'react-router-dom';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { UniversalHeader } from '../theme/UniversalHeader';
import {Away} from '../theme/kit';
import {playgroundHome} from '../plugs/missions';
import { Button } from '../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../shared/ui/card';
import { Input } from '../shared/ui/input';
import { Search, ExternalLink } from 'lucide-react';

export default function Worlds() {
  const navigate=useNavigate();const location=useLocation();
  useExplorationMark({kind:'black-mountain'},location.pathname==='/worlds/black-mountain');
  const newMenu=!!useDesk();
  const [searchQuery, setSearchQuery] = useState('');
  const [showMore, setShowMore] = useState(false);

  const worlds = [
    {id:0,name:"Future Earth",description:"Explore the planet through your Higher Self, regional portals and the Black Mountain proposal",image:"🌍",ctaText:"Explore Earth",action:"future"},
    {
      id: 1,
      name: "My Worlds",
      description: "Your personal collection of virtual spaces and creations",
      image: "🏠",
      ctaText: "Enter Portal",
      action: "enter"
    },
    {
      id: 2,
      name: "Lemuria.life",
      description: "Lemuria Life ecosystem website",
      image: "🏛️",
      ctaText: "Visit Site",
      action: "external",
      url: "https://lemuria.life/"
    },
    {
      id: 3,
      name: "Playground Maps",
      description: "Interactive playground environments for exploration",
      image: "🗺️",
      ctaText: "Enter Portal",
      action: "enter"
    },
    {
      id: 4,
      name: "Lightbody Love",
      description: "Spiritual growth and consciousness expansion community",
      image: "✨",
      ctaText: "Follow",
      action: "external",
      url: "https://www.instagram.com/lightbody.love/"
    },
    {
      id: 5,
      name: "Sulphur Mountain Village",
      description: "External digital concept; not a verified operating community",
      image: "⛰️",
      ctaText: "Enter Portal",
      action: "external",
      url: "https://sulphurmountainroad.vercel.app"
    },
    {
      id: 6,
      name: "Edenverse",
      description: "A paradise of digital experiences and virtual gardens",
      image: "🌿",
      ctaText: "Explore",
      action: "external",
      url: "https://edenverse.buildglare.com/"
    },
    {
      id: 7,
      name: "Decentraland",
      description: "Virtual world owned by its users, built on blockchain",
      image: "🏙️",
      ctaText: "Enter World",
      action: "external",
      url: "https://decentraland.org/"
    },
    {
      id: 8,
      name: "Metaworld",
      description: "Meta's horizon virtual reality social platform",
      image: "🌐",
      ctaText: "Join Now",
      action: "external",
      url: "https://horizon.meta.com/"
    }
  ];

  const comingSoonWorlds = [
    { id: 101, name: "Coming Soon...", description: "New worlds are being created", image: "🚀" },
    { id: 102, name: "Coming Soon...", description: "New worlds are being created", image: "🛸" },
    { id: 103, name: "Coming Soon...", description: "New worlds are being created", image: "🌌" },
    { id: 104, name: "Coming Soon...", description: "New worlds are being created", image: "🎭" }
  ];

  const filteredWorlds = worlds.filter(world => 
    world.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    world.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleAction = (world: typeof worlds[number]) => {
    if(world.action==="future"){navigate("/worlds/future-earth");} else if (world.action === "external" && world.url) {
      window.open(world.url, '_blank', 'noopener,noreferrer');
    } else if (world.action === "enter") {
      navigate('/spatial');
    }
  };

  if(newMenu&&location.pathname!=="/worlds")return <main className="whole-screen"><FutureEarthExplorer/></main>;
  if(location.pathname!=="/worlds")return <main className="min-h-screen bg-background"><UniversalHeader/><div className="mx-auto max-w-6xl px-4 pt-24 pb-28"><FutureEarthExplorer/></div></main>;
  return (
    <div className="min-h-screen bg-background">
      <UniversalHeader />
      
      <div className="pt-20 p-6">
        <div className="max-w-7xl mx-auto"><div className="mb-5"><SectionNav kind="worlds"/></div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-4xl font-bold mb-2">Virtual Worlds</h1>
            <p className="text-muted-foreground">Explore digital environments. External links do not imply partnerships or real-world access.</p><div className="flex flex-wrap gap-3 text-sm"><Link className="underline" to="/portal/communities">Community directory</Link><Link className="underline" to="/tools">Creator tools</Link><Link className="underline" to="/portal/create">Create & connect</Link><Away className="underline" href={playgroundHome+'/zomes'}>Zomes</Away></div>
          </motion.div>

          {/* Search Bar */}
          <div className="relative mb-8">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={20} />
            <Input
              placeholder="Search worlds..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 max-w-md"
            />
          </div>

          {/* Main Worlds Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {filteredWorlds.map((world, index) => (
              <motion.div
                key={world.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-shadow h-full group cursor-pointer">
                  <div className="aspect-video bg-gradient-to-br from-primary/20 to-primary/5 rounded-t-lg flex items-center justify-center relative overflow-hidden">
                    <div className="text-6xl">{world.image}</div>
                    {world.action === "external" && (
                      <ExternalLink className="absolute top-2 right-2 text-primary opacity-60" size={16} />
                    )}
                  </div>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">{world.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-muted-foreground text-sm mb-4">{world.description}</p>
                    <Button 
                      className="w-full" 
                      size="sm"
                      disabled={world.action === "disabled"}
                      onClick={() => handleAction(world)}
                    >
                      {world.ctaText}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Load More Button */}
          <div className="text-center mb-8">
            <Button 
              onClick={() => setShowMore(!showMore)}
              variant="outline"
              size="lg"
            >
              {showMore ? 'Show Less' : 'Load More'}
            </Button>
          </div>

          {/* Coming Soon Worlds */}
          {showMore && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {comingSoonWorlds.map((world, index) => (
                <motion.div
                  key={world.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card className="h-full opacity-60">
                    <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-100 dark:from-gray-800 dark:to-gray-700 rounded-t-lg flex items-center justify-center">
                      <div className="text-6xl">{world.image}</div>
                    </div>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg">{world.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <p className="text-muted-foreground text-sm mb-4">{world.description}</p>
                      <Button className="w-full" size="sm" disabled>
                        Coming Soon
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
