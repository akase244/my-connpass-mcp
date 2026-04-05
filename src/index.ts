#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import {
  searchEventsSchema,
  searchEventsDescription,
  handleSearchEvents,
} from "./tools/search-events.js";
import {
  getUserAttendedEventsSchema,
  getUserAttendedEventsDescription,
  handleGetUserAttendedEvents,
} from "./tools/get-user-attended-events.js";
import {
  getUserPresenterEventsSchema,
  getUserPresenterEventsDescription,
  handleGetUserPresenterEvents,
} from "./tools/get-user-presenter-events.js";
import {
  getUserInfoSchema,
  getUserInfoDescription,
  handleGetUserInfo,
} from "./tools/get-user-info.js";
import {
  getUserGroupsSchema,
  getUserGroupsDescription,
  handleGetUserGroups,
} from "./tools/get-user-groups.js";
import {
  searchGroupsSchema,
  searchGroupsDescription,
  handleSearchGroups,
} from "./tools/search-groups.js";
import {
  getEventPresentationsSchema,
  getEventPresentationsDescription,
  handleGetEventPresentations,
} from "./tools/get-event-presentations.js";
import {
  getEventSchema,
  getEventDescription,
  handleGetEvent,
} from "./tools/get-event.js";
import { getConfig } from "./config.js";

getConfig();

const server = new McpServer({
  name: "connpass",
  version: "1.0.0",
});

server.tool("search_events", searchEventsDescription, searchEventsSchema.shape, handleSearchEvents);
server.tool("get_user_attended_events", getUserAttendedEventsDescription, getUserAttendedEventsSchema.shape, handleGetUserAttendedEvents);
server.tool("get_user_presenter_events", getUserPresenterEventsDescription, getUserPresenterEventsSchema.shape, handleGetUserPresenterEvents);
server.tool("get_user_info", getUserInfoDescription, getUserInfoSchema.shape, handleGetUserInfo);
server.tool("get_user_groups", getUserGroupsDescription, getUserGroupsSchema.shape, handleGetUserGroups);
server.tool("search_groups", searchGroupsDescription, searchGroupsSchema.shape, handleSearchGroups);
server.tool("get_event_presentations", getEventPresentationsDescription, getEventPresentationsSchema.shape, handleGetEventPresentations);
server.tool("get_event", getEventDescription, getEventSchema.shape, handleGetEvent);

const transport = new StdioServerTransport();
await server.connect(transport);
