// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Empty TextEffect-derived nodes carry immutable color provenance. Stock RN
// recurses them without an attachment; an empty marker emits no text fragment.
#pragma once
#include "NativeTextColors.h"
#include "NativeTextMetrics.h"
#include "NativeTextFonts.h"
#include <react/renderer/components/AltrooMuiNativeHostSpec/ShadowNodes.h>
#include <react/renderer/components/text/TextEffectShadowNode.h>
#include <react/renderer/components/view/conversions.h>
#include <react/renderer/core/ConcreteComponentDescriptor.h>
#include <react/renderer/core/propsConversions.h>
#include <array>
#include <cmath>
#include <cstdint>
#include <memory>
#include <stdexcept>
#include <string>

#include "StructuralComponentName.h"
namespace altroo::text_color {
using namespace facebook::react;
inline bool validDecorationStroke(const folly::dynamic *stroke) {
  if (!stroke || !stroke->isObject() || stroke->size() != 2) return false;
  const auto *color = stroke->get_ptr("color");
  const auto *style = stroke->get_ptr("style");
  if (!color || !color->isNumber() || !style || !style->isString()) return false;
  const auto rgba = color->asDouble();
  const auto &pattern = style->getString();
  return std::isfinite(rgba) && rgba >= 0 && rgba <= UINT32_MAX && std::floor(rgba) == rgba &&
      (pattern == "solid" || pattern == "double" || pattern == "dotted" ||
       pattern == "dashed" || pattern == "wavy");
}
class ColorMarkerProps final : public TextEffectProps {
 public:
  ColorMarkerProps() = default;
  ColorMarkerProps(const PropsParserContext &context, const ColorMarkerProps &source,
                   const RawProps &rawProps)
      : TextEffectProps(context, source, rawProps),
        colorProgramme(convertRawProp(context, rawProps, "colorProgramme",
                                      source.colorProgramme, folly::dynamic(nullptr))),
        prepared(colorProgramme == source.colorProgramme
                     ? source.prepared : prepareColorBinding(context, colorProgramme)),
        metricProgramme(convertRawProp(context, rawProps, "metricProgramme", source.metricProgramme, folly::dynamic(nullptr))),
        metrics(metricProgramme == source.metricProgramme ? source.metrics : altroo::text_metrics::preparePresentation(metricProgramme)),
        fontProgramme(convertRawProp(context, rawProps, "fontProgramme", source.fontProgramme, folly::dynamic(nullptr))),
        fonts(fontProgramme == source.fontProgramme ? source.fonts : altroo::text_fonts::preparePresentation(context, fontProgramme)),
        decorationProgramme(convertRawProp(context, rawProps, "decorationProgramme",
                                            source.decorationProgramme, folly::dynamic(nullptr))) {
    // This empty marker cannot adopt an effect name from ordinary TextEffect props.
    effectName.clear();
    effectProps = nullptr;
    const bool clear = decorationProgramme.isBool() && !decorationProgramme.getBool();
    if (clear || (decorationProgramme.isObject() && decorationProgramme.size() == 2 &&
                  validDecorationStroke(decorationProgramme.get_ptr("underline")) &&
                  validDecorationStroke(decorationProgramme.get_ptr("line-through")))) {
      effectName = "AltrooMUIDistinctDecorationMarkerV1";
      effectProps = decorationProgramme;
    }
  }
  folly::dynamic colorProgramme{nullptr};
  std::shared_ptr<const ColorBinding> prepared;
  folly::dynamic metricProgramme{nullptr};
  std::shared_ptr<const altroo::text_metrics::Presentation> metrics;
  folly::dynamic fontProgramme{nullptr};
  std::shared_ptr<const altroo::text_fonts::Presentation> fonts;
  folly::dynamic decorationProgramme{nullptr};
#ifdef RN_SERIALIZABLE_STATE
  ComponentName getDiffPropsImplementationTarget() const override {
    return "AltrooMUITextColorMarker";
  }
  folly::dynamic getDiffProps(const Props *previous) const override {
    const auto *before = previous ? static_cast<const ColorMarkerProps *>(previous) : nullptr;
    folly::dynamic result = folly::dynamic::object();
    if (!before || colorProgramme != before->colorProgramme)
      result["colorProgramme"] = colorProgramme;
    if (!before || metricProgramme != before->metricProgramme)
      result["metricProgramme"] = metricProgramme;
    if (!before || fontProgramme != before->fontProgramme)
      result["fontProgramme"] = fontProgramme;
    if (!before || decorationProgramme != before->decorationProgramme)
      result["decorationProgramme"] = decorationProgramme;
    return result;
  }
#endif
};
// Own fields use classic prop preparation even with the global iterator flag.
static_assert(!HasIteratorSetterCtor<ColorMarkerProps>);
// The owned name has one canonical address across autolinking and the host
// library. The Props base remains TextEffectProps for stock BaseText traversal.
class ColorMarkerShadowNode final : public ConcreteShadowNode<
    AltrooTextColorMarkerName, TextEffectShadowNode, ColorMarkerProps,
    TextEffectEventEmitter> {
 public:
  using ConcreteShadowNode::ConcreteShadowNode;
};
using ColorMarkerComponentDescriptor = ConcreteComponentDescriptor<ColorMarkerShadowNode>;
} // namespace altroo::text_color
namespace facebook::react {
using AltrooTextColorMarkerComponentDescriptor = altroo::text_color::ColorMarkerComponentDescriptor;
}
