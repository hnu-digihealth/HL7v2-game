
// ###########################################################################
// ### Types used for the websocket connection
// ###########################################################################

// defines different connection states
export enum WSConnectionState {
    connecting = 'connecting',
    connected = 'connected',
    disconnected = 'disconnected',
}

// defines message types
export enum WSMessageType {
    assign_id = 'assign_id',
    send_hl7v2 = 'send_hl7v2',
    receive_hl7v2 = 'receive_hl7v2',
    delivery_success = 'delivery_success',
    delivery_error = 'delivery_error',
}

// defines body of message types
export type WSMessage =
    | { type: WSMessageType.assign_id, payload: { stationId: string }}
    | { type: WSMessageType.send_hl7v2, payload: { message: string }}
    | { type: WSMessageType.receive_hl7v2, payload: { message: string, timestamp: string }}
    | { type: WSMessageType.delivery_success, payload: { message: string, timestamp: string, ack?: string }}
    | { type: WSMessageType.delivery_error, payload: { error: string }}

// required to define list of this message type
export type WSReceiveHl7v2Message = Extract<WSMessage, { type: WSMessageType.receive_hl7v2 }>;
export type WSDeliverySuccessMessage = Extract<WSMessage, { type: WSMessageType.delivery_success }>;


// ###########################################################################
// ### Types to handle parsed HL7v2 messages
// ###########################################################################

export type HL7v2Segment = { segment: string, fields: string[] }
export type HL7v2Message = HL7v2Segment[]

export enum HL7v2SegmentType {
    MSH = 'MSH',
}
