import React from 'react';
import {ArrowUp,ArrowUpRight} from 'lucide-react';
import {Brand} from './Header';
export default function Footer({onLaunchPresentation}){
  return <footer><Brand/><button className="pill glass" onClick={onLaunchPresentation}>Launch viewer <ArrowUpRight/></button><a href="#top" aria-label="Back to top"><ArrowUp/></a></footer>
}
