// How much one message from a page may hold (live-core.mjs). In play nothing a page sends needs more than MESSAGE_MOST
// characters. The hello does: it carries the member's Creamery pass, which lists every verified wallet (net/pass.js
// takes 32), about 60 characters each. So a connection's first message may be longer, and only that one: what a stranger
// can make the server read is one HELLO_MOST a connection, whoever they say they are. The websocket itself closes on
// anything over HELLO_MOST bytes, unread.
export const MESSAGE_MOST=1024,HELLO_MOST=4096;
// Whether this visitor's message is too long to read. Asked once for each message, as it comes.
export function tooLong(v,text){const most=v.spoke?MESSAGE_MOST:HELLO_MOST;v.spoke=true;return text.length>most;}
