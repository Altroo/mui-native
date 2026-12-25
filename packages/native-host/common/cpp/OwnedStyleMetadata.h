// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#pragma once
#include "OwnedProgramme.h"
#include "GeneratedParagraphOrigin.h"
#include <folly/json.h>
#include <string>
namespace altroo::owned_channel {
// Immutable parser/capability metadata only. Never constructs the style runtime,
// accesses UIManager, registers hooks or reports mutable owner/generation state.
inline std::string structuralStyleMetadata(bool distinctTextDecoration, bool shadowCases = false,
                                           bool currentColorShadow = false, bool directionCases = false,
                                           bool directionDescendants = false,
                                           bool interactiveDirectionStyles = false,
                                           bool synchronizedDirectionCases = false) {
#ifdef ANDROID
  constexpr auto textColors = "stock-text-color-v2";
#else
  constexpr auto textColors = "stock-text-color-v1";
#endif
  const auto textPaint = !shadowCases ? "stock-text-decoration-cases-v1"
      : currentColorShadow ? "stock-text-paint-cases-v3" : "stock-text-paint-cases-v2";
  folly::dynamic metadata = folly::dynamic::object("schema", 1.0)
      ("service", "owned-structural-style")
      ("host", "AltrooMUIStructuralView")
      ("hostABI", "owned-view-programme-v1")
      ("errorNotification", "async-once-per-generation-v1")
      ("ownedProgrammeProfile", nativeProfile())
      ("structuralCases", "first-last-of-type-v2")
      ("parentStructuralCases", "parent-structural-facts-v1")
      ("inheritedTextColors", textColors)
      ("structuralTextDecoration", textPaint)
      ("inheritedTextMetrics", "stock-text-metrics-v4-alignment")
      ("generatedTextOrigin", folly::dynamic::object("schema", 1.0)
          ("nativeIDPrefix", std::string(generated_text_origin::nativeIDPrefix)));
  if (distinctTextDecoration)
    metadata["distinctTextDecoration"] = "stock-text-decoration-v1";
  if (directionCases && shadowCases) {
    metadata["inheritedDirectionCases"] = "owned-view-direction-v1";
    if (directionDescendants) {
      metadata["inheritedDirectionDescendants"] = "owned-summary-paragraph-direction-v1";
      if (interactiveDirectionStyles)
        metadata["interactiveDirectionStyles"] = synchronizedDirectionCases
            ? "owned-interactive-direction-styles-v2" : "owned-interactive-direction-styles-v1";
    }
  }
  return folly::toJson(metadata);
}
} // namespace altroo::owned_channel
