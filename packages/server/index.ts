import { WebSocketServer } from 'ws';
import { HL7v2Message, HL7v2Segment, WSMessage, WSMessageType } from '@hnu.de/hl7v2-shared';
import 'dotenv/config';
import { config, isValidURI } from './config';

// ###########################################################################
// ### ID Pool
// ###########################################################################

let availableIds: string[] = [];

for (const prefix of config.prefixes) {
    for (let i = 1; i <= config.poolSize / config.prefixes.length; i++) {
        const number = i.toString().padStart(config.poolSize.toString().length, '0');
        availableIds.push(`${prefix}-${number}`);
    }
}

// mixes the array randomly to avoid getting the same ID reassigned
function shake(arr: any[]) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

availableIds = shake(availableIds);


// ###########################################################################
// ### Websocket Server
// ###########################################################################

const wss = new WebSocketServer({ path: config.path, port: config.port });

const clients = new Map();

console.log(`Starting WebSocket server ...`);

console.log('Server configuration:', config);

wss.on('connection', (ws) => {

    // check for available IDs
    if (availableIds.length === 0) {
        console.log('Connection rejected: No available IDs.');
        ws.close(1013, 'Server is full. Please try again later.'); // 1013: Try again later
        return;
    }

    // get ID from pool and assign to station
    const stationId = availableIds.pop();
    if (!stationId) {
        console.log('Connection rejected: Failed to retrieve ID.');
        ws.close(1013, 'Server is full. Please try again later.'); // 1013: Try again later
        return;
    }

    // store client in map
    clients.set(stationId, ws);

    // send station ID to client
    const welcomeMessage = {
        type: WSMessageType.assign_id,
        payload: {
            stationId: stationId,
        },
    } as WSMessage;
    ws.send(JSON.stringify(welcomeMessage));

    console.log(`Client connected. Assigning ID: ${stationId}`);

    // listen for messages and defined message handling
    ws.on('message', async (message) => {
        try {

            // parse every message to type Message
            const parsedMessage: WSMessage = JSON.parse(message.toString());
            console.log(`Received message from ${stationId}`);

            // We only expect one type of message from clients: 'send_hl7v2'
            if (parsedMessage.type === WSMessageType.send_hl7v2) {

                const cleaned = parsedMessage.payload.message

                // Response for sender (empty if validation was skiped)
                let mirthResponse = '';
                
                // make sure host is configured with valid URI before trying the validation
                if (config.oieHost.length != 0 && isValidURI(config.oieHost)) {
                    const response = await fetch(config.oieHost, {
                        method: 'POST',
                        headers: { 'Content-Type': 'text/plain' },
                        body: cleaned,
                    })
                    mirthResponse = await response.blob().then(b => b.text()).then(t => t)

                    if (response.status != 200) {
                        const error = mirthResponse;
                        const errorMessage = {
                            type: WSMessageType.delivery_error,
                            payload: { error: mirthResponse },
                        } as WSMessage;
                        ws.send(JSON.stringify(errorMessage));
                        console.log('Message rejected: ', error);
                        return;
                    }
                } else {
                    console.log("Skipping validation due to invalid OIE host configuration")
                }
                // OIE-response ("Punkt! ..." or information) always to the sender
                const feedbackMessage = {
                    type: WSMessageType.delivery_success,
                    payload: {
                        message: parsedMessage.payload.message,
                        timestamp: new Date().toISOString(),
                        ack: mirthResponse,
                    },
                } as WSMessage;
                ws.send(JSON.stringify(feedbackMessage));
                console.log(`Sent OIE feedback to ${stationId}: ${mirthResponse}`);
                
                // get sender and recipient ID
                const recipientId = parsedMessage.payload.message.split("|")[5]
                if (!recipientId) {
                    const error = 'MSH field 6 is missing.';
                    const errorMessage = {
                        type: WSMessageType.delivery_error,
                        payload: { error },
                    } as WSMessage;
                    ws.send(JSON.stringify(errorMessage));
                    console.log('Message rejected: ', error);
                    return;
                }

                // find the recipient's WebSocket connection in our map.
                const recipientWs = clients.get(recipientId);

                // check if recipient exists and is connected
                if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {

                    const timestamp = new Date().toISOString();

                    // The recipient is connected. Forward the message.
                    const forwardMessage = {
                        type: WSMessageType.receive_hl7v2,
                        payload: {
                            message: parsedMessage.payload.message,
                            timestamp: timestamp,
                        },
                    } as WSMessage;
                    recipientWs.send(JSON.stringify(forwardMessage));
                    console.log(`Forwarded message to ${recipientId}`);
                    
                    // CHANGED: the old ackMessage block was removed here. The
                    // delivery_success message is now sent above, right after
                    // validation, and carries the OIE feedback in payload.ack.
                    // This way the sender gets feedback even if the target
                    // station is offline (scoring happens in the OIE, not in
                    // the recipient).
                    // const ackMessage = {
                    //     type: WSMessageType.delivery_success,
                    //     payload: {
                    //         message: parsedMessage.payload.message,
                    //         timestamp: timestamp,
                    //     },
                    // };
                    // ws.send(JSON.stringify(ackMessage));
                    // console.log(`Sent acknowledgment to ${stationId}`);

                } else {

                    // The recipient is not connected or not found.
                    const error = `Station with ID ${recipientId} is not available.`;
                    const errorMessage = {
                        type: WSMessageType.delivery_error,
                        payload: { error },
                    } as WSMessage;
                    ws.send(JSON.stringify(errorMessage));
                    console.log('Message rejected: ', error);
                }
            }
        } catch (e) {

            // The recipient is not connected or not found.
            const error = 'Processing message failed';
            const errorMessage = {
                type: WSMessageType.delivery_error,
                payload: { error },
            } as WSMessage;
            ws.send(JSON.stringify(errorMessage));
            console.error(error, e);
        }
    });

    // listen to disconnects to free IDs
    ws.on('close', () => {
        console.log(`Client ${stationId} disconnected.`);
        clients.delete(stationId);
        if (stationId) {
            availableIds.push(stationId);
        }
        // shake IDs to avoid getting the same ID reassigned
        availableIds = shake(availableIds);
    });

    ws.on('error', (error) => {
        console.error(`WebSocket error for client ${stationId}:`, error);
    });
});

function getSegment(message: HL7v2Message, segment: string): HL7v2Segment | undefined {
    return message.find((it: HL7v2Segment) => it.segment === segment);
}

console.log(`WebSocket server started on port ${config.port}`);
