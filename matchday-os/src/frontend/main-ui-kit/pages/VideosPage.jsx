import React from "react";
import { Box, Heading, Stack, Text, xcss } from "@forge/react";

import VideosWorkspace from "../components/recruitment/VideosWorkspace";

const panelStyles = xcss({
  backgroundColor: "elevation.surface.raised",
  borderColor: "color.border",
  borderStyle: "solid",
  borderWidth: "border.width",
  borderRadius: "border.radius",
  padding: "space.200",
});

/**
 * VideosPage is the SCOUT DESK video destination: the scouting
 * video library of authorised external links with timestamped
 * observations and clips. It is deliberately separate from the
 * video-session scheduling records used for meetings.
 */
export default function VideosPage(props) {
  return (
    <Stack space="space.300">
      <Box xcss={panelStyles}>
        <Stack space="space.050">
          <Heading as="h2">Videos</Heading>
          <Text color="color.text.subtle">
            Scouting video library: external match and training footage
            with timestamped observations and named clips.
          </Text>
        </Stack>
      </Box>
      <VideosWorkspace roles={props.roles} />
    </Stack>
  );
}
