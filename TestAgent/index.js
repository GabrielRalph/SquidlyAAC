// import { AACGridWrapper } from "../src/AACWebComponent/aac.js";
// import { callFunction, FStore, get, getUID, initialise } from "../src/Firebase/firebase.js";
// import { OBBoard } from "../src/Utils/OpenBoard/openboard.js";

import { callFunction, getUID, initialise, uploadFileToCloud } from "../src/Firebase/firebase.js";
import { NotificationsList } from "../src/Utils/Notifications/notifications.js";
import { parseOBZ } from "../src/Utils/OpenBoard/obz-export.js";
import { ShadowElement } from "../src/Utils/SvgPlus/shadow-element.js";

// const gr = new AACGridWrapper("wrapper-el")
// document.body.appendChild(gr)
await initialise()
console.log(getUID());



class ELWrapper extends ShadowElement {
    constructor() {
        super("wrapper-el", "div");
        this.notifications = this.createChild(NotificationsList)

        this.createChild("button", {
            content: "Upload",
            events: { click: () => this.uploadOBZ() }
        }) 
    }

    uploadOBZ() {
        
    }

    static get usedStyleSheets() { return [
        ...NotificationsList.usedStyleSheets   
    ]}
}

document.body.appendChild(new ELWrapper())

// // const results = await callFunction("AACAgent-onInvokeAgent", { 
// //     threadId,
// //     message: "create a 4 x 5 board about my favourite breakfast foods"
// // }, "australia-southeast1")

// // console.log(results)

// const threadRefKey = getUID() + "-" + threadId

// const doc = await FStore.getDoc(FStore.doc(FStore.collection("aac-threads"), threadRefKey))
// const data = doc.data()

// // console.log(data)
// const board = OBBoard.make(
//     // results.data.outputBoard;
//     JSON.parse(data.outputBoardJson)
// ); 
// console.log(board)
// gr.board = board
