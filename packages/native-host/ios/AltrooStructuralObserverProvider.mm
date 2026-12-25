// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
#import "AltrooStructuralObserverProvider.h"
#include "AltrooStructuralObserver.h"
#import <objc/message.h>

@implementation AltrooStructuralObserverProvider
- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  // Query the linked renderer. Patched sources can coexist with an unpatched
  // prebuilt framework, so source presence alone cannot enable the transport.
  Class layout = NSClassFromString(@"RCTTextLayoutManager");
  const auto supportsVersion = [layout](SEL version) {
    return [layout respondsToSelector:version] &&
        reinterpret_cast<NSUInteger (*)(id, SEL)>(objc_msgSend)(layout, version) == 1;
  };
  const bool distinctTextDecoration =
      supportsVersion(sel_registerName("altrooMuiNativeDistinctDecorationVersion"));
  const bool textMeasureCache =
      supportsVersion(sel_registerName("altrooMuiNativeTextMeasureCacheVersion"));
  return std::make_shared<facebook::react::AltrooStructuralObserver>(
      params.jsInvoker, distinctTextDecoration, textMeasureCache);
}
@end
