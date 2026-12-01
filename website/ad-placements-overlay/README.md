# BatchBoss public supplier-ad overlay
These are the Find a Baker and Marketplace pages based on the December 1 public Xneelo versions. This directory is a source overlay for a later approved release. It does not deploy anything from GitHub. Existing page assets, styles and listing scripts remain in place.
 
The two pages use supplier-ad-slots-v1.css and supplier-ad-slots-v1.js. Upload just those two files and the two corresponding HTML entry pages if released later. A reviewed, eligible campaign supplied by the public ad feed can appear in its designated slot. With no eligible artwork the slot offers a link to the supplier portal; it neither displays a demonstration campaign nor promises that checkout is available.
 
Banner controls are manual and work by keyboard. The sidebar does not rotate. A view hook emits the placement and opaque creative identifier after at least 50% of the loaded creative is visible in an active tab for one continuous second. There is no analytics endpoint, cookie or advertiser reporting yet.
