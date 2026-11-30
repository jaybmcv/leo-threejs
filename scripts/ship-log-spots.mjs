// Keep corrected landings when a build reloads the original pull request descriptions.
const GO_SPOTS={739:'lv=2&at=-27.19,-19.7,22.88&yaw=97&pitch=3&view=first'};
export function correctGoSpots(media){
 const corrected={...media};
 for(const [id,go] of Object.entries(GO_SPOTS))corrected[id]={...media[id],go};
 return corrected;
}
